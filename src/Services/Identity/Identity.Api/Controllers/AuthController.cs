using Identity.Api.Data;
using Identity.Api.Models;
using Identity.Api.Models.Dtos;
using Identity.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Identity.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ITokenService _tokenService;

    public AuthController(AppDbContext db, ITokenService tokenService)
    {
        _db = db;
        _tokenService = tokenService;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
    var emailExists = await _db.Users.AnyAsync(u => u.Email == request.Email);
    if (emailExists)
        return Conflict(new { message = "Email already registered." });

    var allowedRoles = new[] { "Customer", "Admin" };
    var role = allowedRoles.Contains(request.Role) ? request.Role : "Customer";

    var user = new User
    {
        Email = request.Email,
        PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
        FullName = request.FullName,
        Role = role
    };

    _db.Users.Add(user);
    await _db.SaveChangesAsync();

    var (token, expiresAt) = _tokenService.GenerateToken(user);

    return Ok(new AuthResponse(token, user.Email, user.FullName, user.Role, expiresAt));
    }
    
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "Invalid email or password." });

        var (token, expiresAt) = _tokenService.GenerateToken(user);

        return Ok(new AuthResponse(token, user.Email, user.FullName, user.Role, expiresAt));
    }

    [HttpGet("me")]
    [Microsoft.AspNetCore.Authorization.Authorize]
    public async Task<ActionResult> Me()
    {
    var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                 ?? User.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)?.Value;

    if (userId is null || !Guid.TryParse(userId, out var id))
        return Unauthorized();

    var user = await _db.Users.FindAsync(id);
    if (user is null)
        return NotFound();

    return Ok(new
    {
        user.Id,
        user.Email,
        user.FullName,
        user.Role,
        user.CreatedAt
    });
    }
}