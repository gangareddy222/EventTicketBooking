using BuildingBlocks.Events;
using MassTransit;
using Booking.Api.Data;
using Booking.Api.Models;
using Booking.Api.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using Booking.Api.Hubs;

namespace Booking.Api.Consumers;

public class PaymentFailedConsumer : IConsumer<PaymentFailed>
{
    private readonly AppDbContext _db;
    private readonly ISeatLockService _lockService;
    private readonly IHubContext<SeatHub> _hubContext;
    private readonly ILogger<PaymentFailedConsumer> _logger;

    public PaymentFailedConsumer(AppDbContext db, ISeatLockService lockService,  IHubContext<SeatHub> hubContext, ILogger<PaymentFailedConsumer> logger)
    {
        _db = db;
        _lockService = lockService;
        _hubContext = hubContext;
        _logger = logger;
    }

    public async Task Consume(ConsumeContext<PaymentFailed> context)
    {
        var message = context.Message;

        var booking = await _db.Bookings
            .Include(b => b.Seats)
            .FirstOrDefaultAsync(b => b.Id == message.BookingId);

        if (booking is null)
        {
            _logger.LogWarning("Booking {BookingId} not found for PaymentFailed event", message.BookingId);
            return;
        }

        booking.Status = BookingStatus.Cancelled;
        await _db.SaveChangesAsync();

        var seatNumbers = booking.Seats.Select(s => s.SeatNumber).ToList();

        // Release the seat locks immediately so others can book them again, rather than waiting for TTL
        await _lockService.ReleaseLocksAsync(booking.ShowtimeId, seatNumbers, booking.UserId);

        await _hubContext.Clients.Group(booking.ShowtimeId.ToString())
            .SendAsync("SeatsReleased", new { showtimeId = booking.ShowtimeId, seatNumbers });


        _logger.LogWarning("Booking {BookingId} cancelled due to payment failure: {Reason}", booking.Id, message.Reason);
    }
}