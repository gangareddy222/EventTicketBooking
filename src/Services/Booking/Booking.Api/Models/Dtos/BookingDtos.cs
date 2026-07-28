namespace Booking.Api.Models.Dtos;

public record LockSeatsRequest(Guid ShowtimeId, List<string> SeatNumbers);

public record LockSeatsResponse(bool Success, string Message, List<string> LockedSeats, DateTime? LockExpiresAt);

public record CreateBookingRequest(Guid ShowtimeId, List<string> SeatNumbers, decimal TotalAmount);

public record BookingResponse(Guid Id, Guid ShowtimeId, string Status, decimal TotalAmount, List<string> Seats, DateTime CreatedAt);

public record SeatMapResponse(Guid ShowtimeId, List<SeatInfo> Seats);

public record SeatInfo(string SeatNumber, string Status); // "Available", "Locked", "Booked"