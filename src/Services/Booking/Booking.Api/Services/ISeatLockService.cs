namespace Booking.Api.Services;

public interface ISeatLockService
{
    Task<(bool success, List<string> failedSeats)> TryLockSeatsAsync(Guid showtimeId, List<string> seatNumbers, Guid userId);
    Task ReleaseLocksAsync(Guid showtimeId, List<string> seatNumbers, Guid userId);
    Task<bool> IsLockedByUserAsync(Guid showtimeId, string seatNumber, Guid userId);
    Task<Dictionary<string, string>> GetLockStatusAsync(Guid showtimeId, List<string> seatNumbers);
}