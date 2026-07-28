using Microsoft.EntityFrameworkCore;
using Catalog.Api.Models;

namespace Catalog.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Event> Events => Set<Event>();
    public DbSet<Venue> Venues => Set<Venue>();
    public DbSet<Showtime> Showtimes => Set<Showtime>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Showtime>()
            .HasOne(s => s.Event)
            .WithMany(e => e.Showtimes)
            .HasForeignKey(s => s.EventId);

        modelBuilder.Entity<Showtime>()
            .HasOne(s => s.Venue)
            .WithMany(v => v.Showtimes)
            .HasForeignKey(s => s.VenueId);
    }
}