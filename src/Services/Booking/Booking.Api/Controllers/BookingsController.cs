using Booking.Api.Data;
using Booking.Api.Extensions;
using Booking.Api.Models;
using Booking.Api.Models.Dtos;
using Booking.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MassTransit;
using BuildingBlocks.Events;
using Microsoft.AspNetCore.SignalR;
using Booking.Api.Hubs;

namespace Booking.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BookingsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ISeatLockService _lockService;
    private readonly IPublishEndpoint _publishEndpoint;
    private readonly IHubContext<SeatHub> _hubContext;
    private readonly IHttpClientFactory _httpClientFactory;


    public BookingsController(AppDbContext db, ISeatLockService lockService, IPublishEndpoint publishEndpoint, IHubContext<SeatHub> hubContext, IHttpClientFactory httpClientFactory)
    {
        _db = db;
        _lockService = lockService;
        _publishEndpoint = publishEndpoint;
        _hubContext = hubContext;
        _httpClientFactory = httpClientFactory;
    }

   

 private async Task<List<string>> GetSeatLayoutForShowtime(Guid showtimeId)
{
    try
    {
        var client = _httpClientFactory.CreateClient("CatalogService");

        var showtimeResponse = await client.GetAsync($"/api/showtimes/{showtimeId}");
        if (!showtimeResponse.IsSuccessStatusCode)
            return GenerateSeats(100);

        var showtime = await showtimeResponse.Content.ReadFromJsonAsync<ShowtimeInfo>();

        var venueResponse = await client.GetAsync($"/api/venues/{showtime!.VenueId}");
        if (!venueResponse.IsSuccessStatusCode)
            return GenerateSeats(100);

        var venue = await venueResponse.Content.ReadFromJsonAsync<VenueInfo>();

        return GenerateSeats(venue!.TotalSeats);
    }
    catch (Exception ex)
    {
        // Catches BrokenCircuitException (circuit breaker open) and any
        // underlying HttpRequestException Polly rethrows after exhausting retries.
        // Catalog Service being unreachable should degrade gracefully, not crash the request.
        Console.WriteLine($"[Fallback] Could not reach Catalog Service for showtime {showtimeId}: {ex.GetType().Name} - {ex.Message}");
        return GenerateSeats(100);
    }
}

 private static List<string> GenerateSeats(int totalSeats)
{
    var seats = new List<string>();
    var rows = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    var seatsPerRow = (int)Math.Ceiling(totalSeats / 26.0);
    seatsPerRow = Math.Max(seatsPerRow, 10);

    var rowsNeeded = (int)Math.Ceiling(totalSeats / (double)seatsPerRow);

    for (int r = 0; r < rowsNeeded; r++)
    {
        var seatsInThisRow = Math.Min(seatsPerRow, totalSeats - (r * seatsPerRow));
        for (int col = 1; col <= seatsInThisRow; col++)
        {
            seats.Add($"{rows[r]}{col}");
        }
    }

    return seats;
}

// Small DTOs just for deserializing the Catalog Service responses we need
private record ShowtimeInfo(Guid Id, Guid VenueId);
private record VenueInfo(Guid Id, int TotalSeats);



    [HttpGet("seatmap/{showtimeId}")]
    public async Task<ActionResult<SeatMapResponse>> GetSeatMap(Guid showtimeId)
    {
    var userId = User.GetUserId();
    var seatNumbers = await GetSeatLayoutForShowtime(showtimeId);

    var bookedSeats = await _db.BookingSeats
        .Where(bs => bs.Booking!.ShowtimeId == showtimeId && bs.Booking.Status == BookingStatus.Confirmed)
        .Select(bs => bs.SeatNumber)
        .ToListAsync();

    var lockStatus = await _lockService.GetLockStatusAsync(showtimeId, seatNumbers);

    var seatInfos = new List<SeatInfo>();
    foreach (var seat in seatNumbers)
    {
        string status;
        if (bookedSeats.Contains(seat))
        {
            status = "Booked";
        }
        else if (lockStatus[seat] == "Locked")
        {
            var ownedByMe = await _lockService.IsLockedByUserAsync(showtimeId, seat, userId);
            status = ownedByMe ? "YourHold" : "Locked";
        }
        else
        {
            status = "Available";
        }
        seatInfos.Add(new SeatInfo(seat, status));
    }

    return Ok(new SeatMapResponse(showtimeId, seatInfos));
    }

    [HttpPost("lock-seats")]
    public async Task<ActionResult<LockSeatsResponse>> LockSeats(LockSeatsRequest request)
    {
    var userId = User.GetUserId();

    var alreadyBooked = await _db.BookingSeats
        .Where(bs => bs.Booking!.ShowtimeId == request.ShowtimeId
                  && bs.Booking.Status == BookingStatus.Confirmed
                  && request.SeatNumbers.Contains(bs.SeatNumber))
        .Select(bs => bs.SeatNumber)
        .ToListAsync();

    if (alreadyBooked.Count > 0)
    {
        return Ok(new LockSeatsResponse(false, "Some seats are already booked.", alreadyBooked, null));
    }

    var (success, failedSeats) = await _lockService.TryLockSeatsAsync(request.ShowtimeId, request.SeatNumbers, userId);

    if (!success)
    {
        return Ok(new LockSeatsResponse(false, "Some seats are currently held by another user.", failedSeats, null));
    }

    // Broadcast to everyone viewing this showtime that these seats just got locked
    await _hubContext.Clients.Group(request.ShowtimeId.ToString())
        .SendAsync("SeatsLocked", new { showtimeId = request.ShowtimeId, seatNumbers = request.SeatNumbers });

    return Ok(new LockSeatsResponse(true, "Seats locked successfully.", request.SeatNumbers, DateTime.UtcNow.AddMinutes(5)));
    }
    

    [HttpPost]
    public async Task<ActionResult<BookingResponse>> CreateBooking(CreateBookingRequest request)
    {
    var userId = User.GetUserId();

    foreach (var seat in request.SeatNumbers)
    {
        var owns = await _lockService.IsLockedByUserAsync(request.ShowtimeId, seat, userId);
        if (!owns)
        {
            return BadRequest(new { message = $"You do not hold a lock on seat {seat}. Please re-select your seats." });
        }
    }

    var booking = new BookingOrder
    {
        UserId = userId,
        ShowtimeId = request.ShowtimeId,
        Status = BookingStatus.Pending,
        TotalAmount = request.TotalAmount,
        Seats = request.SeatNumbers.Select(s => new BookingSeat { SeatNumber = s }).ToList()
    };

    _db.Bookings.Add(booking);
    await _db.SaveChangesAsync();

    // NOTE: no longer publishing BookingCreated here - that now happens
    // only when the user explicitly confirms payment via POST /api/bookings/{id}/pay

    return Ok(new BookingResponse(
        booking.Id, booking.ShowtimeId, booking.Status.ToString(),
        booking.TotalAmount, request.SeatNumbers, booking.CreatedAt));
    }

    [HttpGet("history")]
    public async Task<ActionResult<List<BookingResponse>>> GetHistory()
    {
        var userId = User.GetUserId();

        var bookings = await _db.Bookings
            .Where(b => b.UserId == userId)
            .Include(b => b.Seats)
            .OrderByDescending(b => b.CreatedAt)
            .Select(b => new BookingResponse(
                b.Id, b.ShowtimeId, b.Status.ToString(), b.TotalAmount,
                b.Seats.Select(s => s.SeatNumber).ToList(), b.CreatedAt))
            .ToListAsync();

        return Ok(bookings);
    }
    [HttpPost("{id}/pay")]
public async Task<ActionResult> TriggerPayment(Guid id)
{
    var userId = User.GetUserId();

    var booking = await _db.Bookings
        .Include(b => b.Seats)
        .FirstOrDefaultAsync(b => b.Id == id);

    if (booking is null)
        return NotFound(new { message = "Booking not found." });

    if (booking.UserId != userId)
        return Forbid();

    if (booking.Status != BookingStatus.Pending)
        return BadRequest(new { message = $"This booking is already {booking.Status}." });

    var seatNumbers = booking.Seats.Select(s => s.SeatNumber).ToList();

    // NOW we publish - this is the moment the user clicked "Pay Now"
    await _publishEndpoint.Publish(new BookingCreated(
        booking.Id, booking.UserId, booking.ShowtimeId,
        seatNumbers, booking.TotalAmount, booking.CreatedAt
    ));

    return Ok(new { message = "Payment initiated." });
}


}