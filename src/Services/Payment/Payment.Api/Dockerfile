FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY ["src/Services/Payment/Payment.Api/Payment.Api.csproj", "src/Services/Payment/Payment.Api/"]
COPY ["src/Shared/BuildingBlocks/BuildingBlocks/BuildingBlocks.csproj", "src/Shared/BuildingBlocks/BuildingBlocks/"]
RUN dotnet restore "src/Services/Payment/Payment.Api/Payment.Api.csproj"

COPY . .
WORKDIR "/src/src/Services/Payment/Payment.Api"
RUN dotnet build "Payment.Api.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "Payment.Api.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=publish /app/publish .
EXPOSE 8080
ENTRYPOINT ["dotnet", "Payment.Api.dll"]