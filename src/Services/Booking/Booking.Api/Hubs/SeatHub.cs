using Microsoft.AspNetCore.SignalR;

namespace Booking.Api.Hubs;

public class SeatHub : Hub
{
    // Clients call this after connecting, to "subscribe" to updates for a specific showtime
    public async Task JoinShowtimeGroup(string showtimeId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, showtimeId);
    }

    public async Task LeaveShowtimeGroup(string showtimeId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, showtimeId);
    }
}