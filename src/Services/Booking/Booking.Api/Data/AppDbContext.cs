using Microsoft.EntityFrameworkCore;
using Booking.Api.Models;


namespace Booking.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<BookingOrder> Bookings => Set<BookingOrder>();
    public DbSet<BookingSeat> BookingSeats => Set<BookingSeat>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<BookingOrder>()
            .Property(b => b.Status)
            .HasConversion<string>(); // store enum as readable string, not int

        modelBuilder.Entity<BookingSeat>()
            .HasOne(bs => bs.Booking)
            .WithMany(b => b.Seats)
            .HasForeignKey(bs => bs.BookingId);
    }
}