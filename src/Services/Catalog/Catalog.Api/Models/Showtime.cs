namespace Catalog.Api.Models;

public class Showtime
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid EventId { get; set; }
    public Event? Event { get; set; }

    public Guid VenueId { get; set; }
    public Venue? Venue { get; set; }

    public DateTime StartTime { get; set; }
    public decimal Price { get; set; }
}