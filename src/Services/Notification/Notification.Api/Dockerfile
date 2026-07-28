FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY ["src/Services/Notification/Notification.Api/Notification.Api.csproj", "src/Services/Notification/Notification.Api/"]
COPY ["src/Shared/BuildingBlocks/BuildingBlocks/BuildingBlocks.csproj", "src/Shared/BuildingBlocks/BuildingBlocks/"]
RUN dotnet restore "src/Services/Notification/Notification.Api/Notification.Api.csproj"

COPY . .
WORKDIR "/src/src/Services/Notification/Notification.Api"
RUN dotnet build "Notification.Api.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "Notification.Api.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=publish /app/publish .
EXPOSE 8080
ENTRYPOINT ["dotnet", "Notification.Api.dll"]