namespace Catalog.Api.Models.Dtos;

public record CreateEventRequest(string Title, string Description, string Category, string? ImageUrl);

public record EventResponse(Guid Id, string Title, string Description, string Category, string? ImageUrl, DateTime CreatedAt);

public record CreateVenueRequest(string Name, string City, string Address, int TotalSeats);

public record VenueResponse(Guid Id, string Name, string City, string Address, int TotalSeats);

public record CreateShowtimeRequest(Guid EventId, Guid VenueId, DateTime StartTime, decimal Price);

public record ShowtimeResponse(Guid Id, Guid EventId, string EventTitle, Guid VenueId, string VenueName, DateTime StartTime, decimal Price);

public record UpdateEventRequest(string Title, string Description, string Category, string? ImageUrl);