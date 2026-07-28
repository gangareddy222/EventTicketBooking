namespace BuildingBlocks.Events;

// Published by Booking Service when a pending booking is created
public record BookingCreated(
    Guid BookingId,
    Guid UserId,
    Guid ShowtimeId,
    List<string> SeatNumbers,
    decimal TotalAmount,
    DateTime CreatedAt
);

// Published by Payment Service after processing
public record PaymentCompleted(
    Guid BookingId,
    Guid UserId,
    decimal AmountPaid,
    DateTime PaidAt
);

public record PaymentFailed(
    Guid BookingId,
    Guid UserId,
    string Reason,
    DateTime FailedAt
);

// Published by Booking Service after it updates status based on PaymentCompleted
public record BookingConfirmed(
    Guid BookingId,
    Guid UserId,
    Guid ShowtimeId,
    List<string> SeatNumbers,
    DateTime ConfirmedAt
);