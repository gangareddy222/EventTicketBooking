namespace Payment.Api.Models;

public enum PaymentStatus
{
    Processing,
    Success,
    Failed
}

public class PaymentTransaction
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BookingId { get; set; }
    public Guid UserId { get; set; }
    public decimal Amount { get; set; }
    public PaymentStatus Status { get; set; } = PaymentStatus.Processing;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}