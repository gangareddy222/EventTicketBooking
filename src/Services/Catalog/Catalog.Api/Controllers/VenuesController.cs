using Catalog.Api.Data;
using Catalog.Api.Models;
using Catalog.Api.Models.Dtos;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace Catalog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class VenuesController : ControllerBase
{
    private readonly AppDbContext _db;

    public VenuesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<VenueResponse>> Create(CreateVenueRequest request)
    {
        var venue = new Venue
        {
            Name = request.Name,
            City = request.City,
            Address = request.Address,
            TotalSeats = request.TotalSeats
        };

        _db.Venues.Add(venue);
        await _db.SaveChangesAsync();

        return Ok(new VenueResponse(venue.Id, venue.Name, venue.City, venue.Address, venue.TotalSeats));
    }

    [HttpGet]
    public async Task<ActionResult<List<VenueResponse>>> GetAll()
    {
        var venues = await _db.Venues
            .Select(v => new VenueResponse(v.Id, v.Name, v.City, v.Address, v.TotalSeats))
            .ToListAsync();

        return Ok(venues);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<VenueResponse>> GetById(Guid id)
    {
    var venue = await _db.Venues.FindAsync(id);
    if (venue is null) return NotFound();

    return Ok(new VenueResponse(venue.Id, venue.Name, venue.City, venue.Address, venue.TotalSeats));
    }
}