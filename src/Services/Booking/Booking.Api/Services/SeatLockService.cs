using StackExchange.Redis;

namespace Booking.Api.Services;

public class SeatLockService : ISeatLockService
{
    private readonly IConnectionMultiplexer _redis;
    private static readonly TimeSpan LockDuration = TimeSpan.FromMinutes(5);

    public SeatLockService(IConnectionMultiplexer redis)
    {
        _redis = redis;
    }

    private static string LockKey(Guid showtimeId, string seatNumber) => $"seatlock:{showtimeId}:{seatNumber}";

    public async Task<(bool success, List<string> failedSeats)> TryLockSeatsAsync(Guid showtimeId, List<string> seatNumbers, Guid userId)
    {
        var db = _redis.GetDatabase();
        var acquiredSeats = new List<string>();
        var failedSeats = new List<string>();

        foreach (var seat in seatNumbers)
        {
            var key = LockKey(showtimeId, seat);

            // SETNX equivalent: only succeeds if the key doesn't already exist
            var acquired = await db.StringSetAsync(key, userId.ToString(), LockDuration, When.NotExists);

            if (acquired)
            {
                acquiredSeats.Add(seat);
            }
            else
            {
                failedSeats.Add(seat);
            }
        }

        // If ANY seat failed to lock, roll back the ones we did acquire
        // (all-or-nothing booking experience - don't leave the user holding half a selection)
        if (failedSeats.Count > 0)
        {
            foreach (var seat in acquiredSeats)
            {
                await db.KeyDeleteAsync(LockKey(showtimeId, seat));
            }
            return (false, failedSeats);
        }

        return (true, new List<string>());
    }

    public async Task ReleaseLocksAsync(Guid showtimeId, List<string> seatNumbers, Guid userId)
    {
        var db = _redis.GetDatabase();

        foreach (var seat in seatNumbers)
        {
            var key = LockKey(showtimeId, seat);
            var currentOwner = await db.StringGetAsync(key);

            // Only release if THIS user owns the lock - don't accidentally release someone else's
            if (currentOwner.HasValue && currentOwner == userId.ToString())
            {
                await db.KeyDeleteAsync(key);
            }
        }
    }

    public async Task<bool> IsLockedByUserAsync(Guid showtimeId, string seatNumber, Guid userId)
    {
        var db = _redis.GetDatabase();
        var owner = await db.StringGetAsync(LockKey(showtimeId, seatNumber));
        return owner.HasValue && owner == userId.ToString();
    }

    public async Task<Dictionary<string, string>> GetLockStatusAsync(Guid showtimeId, List<string> seatNumbers)
    {
        var db = _redis.GetDatabase();
        var result = new Dictionary<string, string>();

        foreach (var seat in seatNumbers)
        {
            var owner = await db.StringGetAsync(LockKey(showtimeId, seat));
            result[seat] = owner.HasValue ? "Locked" : "Available";
        }

        return result;
    }
}