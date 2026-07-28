using Identity.Api.Models;

namespace Identity.Api.Services;

public interface ITokenService
{
    (string token, DateTime expiresAt) GenerateToken(User user);
}