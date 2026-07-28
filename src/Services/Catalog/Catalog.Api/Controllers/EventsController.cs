using System.Text.Json;
using Catalog.Api.Data;
using Catalog.Api.Models;
using Catalog.Api.Models.Dtos;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StackExchange.Redis;
using Microsoft.AspNetCore.Authorization;

namespace Catalog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EventsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConnectionMultiplexer _redis;
    private const int CacheTtlMinutes = 5;

    public EventsController(AppDbContext db, IConnectionMultiplexer redis)
    {
        _db = db;
        _redis = redis;
    }

    // CREATE - writes to DB, then invalidates the list cache
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<EventResponse>> Create(CreateEventRequest request)
    {
        var ev = new Event
        {
            Title = request.Title,
            Description = request.Description,
            Category = request.Category,
            ImageUrl = request.ImageUrl
        };

        _db.Events.Add(ev);
        await _db.SaveChangesAsync();

        // Invalidate cached list since data changed
        var cache = _redis.GetDatabase();
        await cache.KeyDeleteAsync("events:all");

        return Ok(new EventResponse(ev.Id, ev.Title, ev.Description, ev.Category, ev.ImageUrl, ev.CreatedAt));
    }

    // READ (list) - cache-aside pattern
    [HttpGet]
    public async Task<ActionResult<List<EventResponse>>> GetAll()
    {
        var cache = _redis.GetDatabase();
        const string cacheKey = "events:all";

        // 1. Try cache first
        var cached = await cache.StringGetAsync(cacheKey);
        if (cached.HasValue)
        {
            var cachedEvents = JsonSerializer.Deserialize<List<EventResponse>>(cached!);
            Response.Headers.Append("X-Cache", "HIT");
            return Ok(cachedEvents);
        }

        // 2. Cache miss - go to DB
        var events = await _db.Events
            .Select(e => new EventResponse(e.Id, e.Title, e.Description, e.Category, e.ImageUrl, e.CreatedAt))
            .ToListAsync();

        // 3. Populate cache for next time, with TTL
        await cache.StringSetAsync(cacheKey, JsonSerializer.Serialize(events), TimeSpan.FromMinutes(CacheTtlMinutes));

        Response.Headers.Append("X-Cache", "MISS");
        return Ok(events);
    }

    // READ (single) - also cached, separate key per event
    [HttpGet("{id}")]
    public async Task<ActionResult<EventResponse>> GetById(Guid id)
    {
        var cache = _redis.GetDatabase();
        var cacheKey = $"events:{id}";

        var cached = await cache.StringGetAsync(cacheKey);
        if (cached.HasValue)
        {
            Response.Headers.Append("X-Cache", "HIT");
            return Ok(JsonSerializer.Deserialize<EventResponse>(cached!));
        }

        var ev = await _db.Events.FindAsync(id);
        if (ev is null) return NotFound();

        var response = new EventResponse(ev.Id, ev.Title, ev.Description, ev.Category, ev.ImageUrl, ev.CreatedAt);

        await cache.StringSetAsync(cacheKey, JsonSerializer.Serialize(response), TimeSpan.FromMinutes(CacheTtlMinutes));

        Response.Headers.Append("X-Cache", "MISS");
        return Ok(response);
    }

    [HttpPut("{id}")]
[Authorize(Roles = "Admin")]
public async Task<ActionResult<EventResponse>> Update(Guid id, UpdateEventRequest request)
{
    var ev = await _db.Events.FindAsync(id);
    if (ev is null) return NotFound(new { message = "Event not found." });

    ev.Title = request.Title;
    ev.Description = request.Description;
    ev.Category = request.Category;
    ev.ImageUrl = request.ImageUrl;

    await _db.SaveChangesAsync();

    // Invalidate both the list cache and this event's individual cache entry
    var cache = _redis.GetDatabase();
    await cache.KeyDeleteAsync("events:all");
    await cache.KeyDeleteAsync($"events:{id}");

    return Ok(new EventResponse(ev.Id, ev.Title, ev.Description, ev.Category, ev.ImageUrl, ev.CreatedAt));
}


}