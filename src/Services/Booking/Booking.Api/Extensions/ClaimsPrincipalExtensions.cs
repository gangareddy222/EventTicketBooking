using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;

namespace Booking.Api.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static Guid GetUserId(this ClaimsPrincipal user)
    {
        var id = user.FindFirst(ClaimTypes.NameIdentifier)?.Value
                 ?? user.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;

        return Guid.TryParse(id, out var guid) ? guid : throw new UnauthorizedAccessException("Invalid user token.");
    }
}