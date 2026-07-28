using BuildingBlocks.Events;
using MassTransit;
using Booking.Api.Data;
using Booking.Api.Models;
using Booking.Api.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using Booking.Api.Hubs;

namespace Booking.Api.Consumers;

public class PaymentCompletedConsumer : IConsumer<PaymentCompleted>
{
    private readonly AppDbContext _db;
    private readonly ISeatLockService _lockService;
    private readonly IPublishEndpoint _publishEndpoint;
    private readonly IHubContext<SeatHub> _hubContext;
    private readonly ILogger<PaymentCompletedConsumer> _logger;

    public PaymentCompletedConsumer(AppDbContext db, ISeatLockService lockService, IPublishEndpoint publishEndpoint,IHubContext<SeatHub> hubContext, ILogger<PaymentCompletedConsumer> logger)
    {
        _db = db;
        _lockService = lockService;
        _publishEndpoint = publishEndpoint;
        _hubContext = hubContext;
        _logger = logger;
    }

    public async Task Consume(ConsumeContext<PaymentCompleted> context)
    {
        var message = context.Message;

        var booking = await _db.Bookings
            .Include(b => b.Seats)
            .FirstOrDefaultAsync(b => b.Id == message.BookingId);

        if (booking is null)
        {
            _logger.LogWarning("Booking {BookingId} not found for PaymentCompleted event", message.BookingId);
            return;
        }

        booking.Status = BookingStatus.Confirmed;
        await _db.SaveChangesAsync();

        var seatNumbers = booking.Seats.Select(s => s.SeatNumber).ToList();

        // Release Redis locks - seats are now permanently booked in Postgres, no longer need the temp hold
        await _lockService.ReleaseLocksAsync(booking.ShowtimeId, seatNumbers, booking.UserId);

        await _hubContext.Clients.Group(booking.ShowtimeId.ToString())
            .SendAsync("SeatsBooked", new { showtimeId = booking.ShowtimeId, seatNumbers });


        _logger.LogInformation("Booking {BookingId} confirmed", booking.Id);

        await _publishEndpoint.Publish(new BookingConfirmed(
            booking.Id, booking.UserId, booking.ShowtimeId, seatNumbers, DateTime.UtcNow
        ));
    }
}