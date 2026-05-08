using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddCors();

var app = builder.Build();

app.UseCors(x => x.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
app.UseDefaultFiles();
app.UseStaticFiles();

var dataFile = "medicines.json";
var salesFile = "sales.json";

List<Medicine> GetMedicines()
{
    if (!File.Exists(dataFile)) return new List<Medicine>();
    var json = File.ReadAllText(dataFile);
    return JsonSerializer.Deserialize<List<Medicine>>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new List<Medicine>();
}

void SaveMedicines(List<Medicine> medicines)
{
    var json = JsonSerializer.Serialize(medicines);
    File.WriteAllText(dataFile, json);
}

List<SaleRecord> GetSales()
{
    if (!File.Exists(salesFile)) return new List<SaleRecord>();
    var json = File.ReadAllText(salesFile);
    return JsonSerializer.Deserialize<List<SaleRecord>>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new List<SaleRecord>();
}

void SaveSales(List<SaleRecord> sales)
{
    var json = JsonSerializer.Serialize(sales);
    File.WriteAllText(salesFile, json);
}

app.MapGet("/api/medicines", () =>
{
    return Results.Ok(GetMedicines());
});

app.MapPost("/api/medicines", (Medicine medicine) =>
{
    if (string.IsNullOrEmpty(medicine.Id))
    {
        medicine.Id = Guid.NewGuid().ToString();
    }
    var medicines = GetMedicines();
    medicines.Add(medicine);
    SaveMedicines(medicines);
    return Results.Ok(medicine);
});

app.MapPost("/api/medicines/{id}/sell", (string id, SaleRequest request) =>
{
    var medicines = GetMedicines();
    var med = medicines.FirstOrDefault(m => m.Id == id);
    if (med == null) return Results.NotFound();

    if (med.Quantity < request.Quantity)
        return Results.BadRequest("Not enough quantity in stock.");

    med.Quantity -= request.Quantity;
    SaveMedicines(medicines);

    var sales = GetSales();
    sales.Add(new SaleRecord { 
        MedicineId = id, 
        MedicineName = med.FullName, 
        QuantitySold = request.Quantity, 
        Date = DateTime.UtcNow, 
        TotalPrice = request.Quantity * med.Price 
    });
    SaveSales(sales);

    return Results.Ok(med);
});

app.Run();

class Medicine
{
    public string Id { get; set; }
    public string FullName { get; set; }
    public string Notes { get; set; }
    public DateTime ExpiryDate { get; set; }
    public int Quantity { get; set; }
    public decimal Price { get; set; }
    public string Brand { get; set; }
}

class SaleRequest
{
    public int Quantity { get; set; }
}

class SaleRecord
{
    public string MedicineId { get; set; }
    public string MedicineName { get; set; }
    public int QuantitySold { get; set; }
    public DateTime Date { get; set; }
    public decimal Price { get; set; }
    public decimal TotalPrice { get; set; }
}
