using System.Text.Json;
using Catalog.Api.Data;
using Catalog.Api.Models;
using Catalog.Api.Models.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StackExchange.Redis;

namespace Catalog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ShowtimesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConnectionMultiplexer _redis;
    private readonly ILogger<ShowtimesController> _logger;
    private const int CacheTtlMinutes = 5;

    public ShowtimesController(AppDbContext db, IConnectionMultiplexer redis, ILogger<ShowtimesController> logger)
    {
        _db = db;
        _redis = redis;
        _logger = logger;
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ShowtimeResponse>> Create(CreateShowtimeRequest request)
    {
        var eventExists = await _db.Events.AnyAsync(e => e.Id == request.EventId);
        _logger.LogInformation("Event check for ID {EventId}: Exists = {EventExists}", 
        request.EventId, eventExists);
        if (!eventExists) return NotFound(new { message = "Event not found." });

        var venue = await _db.Venues.FindAsync(request.VenueId);
        _logger.LogInformation("Venue check for ID {VenueId}: Found = {VenueFound}", 
        request.VenueId, venue != null);
        if (venue is null) return NotFound(new { message = "Venue not found." });

        var showtime = new Showtime
        {
            EventId = request.EventId,
            VenueId = request.VenueId,
            StartTime = request.StartTime,
            Price = request.Price
        };

        _db.Showtimes.Add(showtime);
        await _db.SaveChangesAsync();

        // Invalidate the cached list for this event since a new showtime was added
        var cache = _redis.GetDatabase();
        await cache.KeyDeleteAsync($"showtimes:event:{request.EventId}");

        var ev = await _db.Events.FindAsync(request.EventId);

        return Ok(new ShowtimeResponse(
            showtime.Id, showtime.EventId, ev!.Title,
            showtime.VenueId, venue.Name, showtime.StartTime, showtime.Price));
    }

    // List all showtimes for a given event - cached per event
    [HttpGet("event/{eventId}")]
    public async Task<ActionResult<List<ShowtimeResponse>>> GetByEvent(Guid eventId)
    {
        var cache = _redis.GetDatabase();
        var cacheKey = $"showtimes:event:{eventId}";

        var cached = await cache.StringGetAsync(cacheKey);
        if (cached.HasValue)
        {
            Response.Headers.Append("X-Cache", "HIT");
            return Ok(JsonSerializer.Deserialize<List<ShowtimeResponse>>(cached!));
        }

        var showtimes = await _db.Showtimes
            .Where(s => s.EventId == eventId)
            .Include(s => s.Event)
            .Include(s => s.Venue)
            .Select(s => new ShowtimeResponse(
                s.Id, s.EventId, s.Event!.Title,
                s.VenueId, s.Venue!.Name, s.StartTime, s.Price))
            .ToListAsync();

        await cache.StringSetAsync(cacheKey, JsonSerializer.Serialize(showtimes), TimeSpan.FromMinutes(CacheTtlMinutes));

        Response.Headers.Append("X-Cache", "MISS");
        return Ok(showtimes);
    }

    // Get a single showtime by id - used later by Booking Service to validate/price a booking
    [HttpGet("{id}")]
    public async Task<ActionResult<ShowtimeResponse>> GetById(Guid id)
    {
        var showtime = await _db.Showtimes
            .Include(s => s.Event)
            .Include(s => s.Venue)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (showtime is null) return NotFound();

        return Ok(new ShowtimeResponse(
            showtime.Id, showtime.EventId, showtime.Event!.Title,
            showtime.VenueId, showtime.Venue!.Name, showtime.StartTime, showtime.Price));
    }
}