using BuildingBlocks.Events;
using MassTransit;
using Payment.Api.Data;
using Payment.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Payment.Api.Consumers;

public class BookingCreatedConsumer : IConsumer<BookingCreated>
{
    private readonly AppDbContext _db;
    private readonly ILogger<BookingCreatedConsumer> _logger;

    public BookingCreatedConsumer(AppDbContext db, ILogger<BookingCreatedConsumer> logger)
    {
        _db = db;
        _logger = logger;
    }

    
    public async Task Consume(ConsumeContext<BookingCreated> context)
{
    var message = context.Message;

    // Idempotency check - if we've already processed this booking, don't do it again.
    // Message brokers guarantee "at-least-once" delivery, not "exactly-once",
    // so consumers must tolerate receiving the same message more than once.
    var existingPayment = await _db.Payments.FirstOrDefaultAsync(p => p.BookingId == message.BookingId);
    if (existingPayment is not null)
    {
        _logger.LogInformation("Payment already exists for Booking {BookingId} (Status: {Status}), skipping duplicate processing", message.BookingId, existingPayment.Status);
        return;
    }

    _logger.LogInformation("Processing payment for Booking {BookingId}, Amount {Amount}", message.BookingId, message.TotalAmount);

    await Task.Delay(2000);

    var isSuccess = Random.Shared.Next(1, 101) <= 90;

    var payment = new PaymentTransaction
    {
        BookingId = message.BookingId,
        UserId = message.UserId,
        Amount = message.TotalAmount,
        Status = isSuccess ? PaymentStatus.Success : PaymentStatus.Failed
    };

    _db.Payments.Add(payment);
    await _db.SaveChangesAsync();

    if (isSuccess)
    {
        _logger.LogInformation("Payment succeeded for Booking {BookingId}", message.BookingId);
        await context.Publish(new PaymentCompleted(
            message.BookingId, message.UserId, message.TotalAmount, DateTime.UtcNow
        ));
    }
    else
    {
        _logger.LogWarning("Payment failed for Booking {BookingId}", message.BookingId);
        await context.Publish(new PaymentFailed(
            message.BookingId, message.UserId, "Payment gateway declined the transaction.", DateTime.UtcNow
        ));
    }
   }
}