FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY ["src/Services/Booking/Booking.Api/Booking.Api.csproj", "src/Services/Booking/Booking.Api/"]
COPY ["src/Shared/BuildingBlocks/BuildingBlocks/BuildingBlocks.csproj", "src/Shared/BuildingBlocks/BuildingBlocks/"]
RUN dotnet restore "src/Services/Booking/Booking.Api/Booking.Api.csproj"

COPY . .
WORKDIR "/src/src/Services/Booking/Booking.Api"
RUN dotnet build "Booking.Api.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "Booking.Api.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=publish /app/publish .
EXPOSE 8080
ENTRYPOINT ["dotnet", "Booking.Api.dll"]