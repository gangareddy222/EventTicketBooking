using BuildingBlocks.Events;
using MassTransit;
using Notification.Api.Data;
using Notification.Api.Models;

namespace Notification.Api.Consumers;

public class BookingConfirmedConsumer : IConsumer<BookingConfirmed>
{
    private readonly AppDbContext _db;
    private readonly ILogger<BookingConfirmedConsumer> _logger;

    public BookingConfirmedConsumer(AppDbContext db, ILogger<BookingConfirmedConsumer> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task Consume(ConsumeContext<BookingConfirmed> context)
    {
        var message = context.Message;
        var seatList = string.Join(", ", message.SeatNumbers);
        var text = $"Your booking is confirmed! Seats: {seatList}. Enjoy the show!";

        var notification = new NotificationRecord
        {
            UserId = message.UserId,
            BookingId = message.BookingId,
            Message = text
        };

        _db.Notifications.Add(notification);
        await _db.SaveChangesAsync();

        // In a real system, this is where you'd call SendGrid, Twilio, etc.
        // For our demo, we just log it - simulating an email/SMS being "sent"
        _logger.LogInformation("📧 [MOCK EMAIL] To User {UserId}: {Message}", message.UserId, text);
    }
}