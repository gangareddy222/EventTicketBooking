namespace Catalog.Api.Models;

public class Venue
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public int TotalSeats { get; set; }

    public ICollection<Showtime> Showtimes { get; set; } = new List<Showtime>();
}