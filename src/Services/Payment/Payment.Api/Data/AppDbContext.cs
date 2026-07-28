using Microsoft.EntityFrameworkCore;
using Payment.Api.Models;

namespace Payment.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<PaymentTransaction> Payments => Set<PaymentTransaction>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<PaymentTransaction>()
            .Property(p => p.Status)
            .HasConversion<string>();
        modelBuilder.Entity<PaymentTransaction>()
        .HasIndex(p => p.BookingId)
        .IsUnique();
    }
}