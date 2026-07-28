namespace Booking.Api.Models;

public class BookingSeat
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BookingId { get; set; }
    public BookingOrder? Booking { get; set; }
    public string SeatNumber { get; set; } = string.Empty;
}