using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProjectManagement.Api.Data;
using ProjectManagement.Api.DTOs;
using ProjectManagement.Api.Entities;
using System.Threading.Tasks;

namespace ProjectManagement.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize] // Bu controller'daki tüm endpoint'ler en azından giriş yapmış olmayı gerektirir.
    public class TechnologiesController : ControllerBase
    {
        private readonly ProjectManagementDbContext _context;

        public TechnologiesController(ProjectManagementDbContext context)
        {
            _context = context;
        }

        // --- TÜM TEKNOLOJİLERİ LİSTELEYEN ENDPOINT ---
        [AllowAnonymous]
        [HttpGet]
        // [Authorize] yukarıda olduğu için rol belirtmezsek tüm giriş yapmış kullanıcılar erişebilir.
        public async Task<IActionResult> GetAllTechnologies()
        {
            var technologies = await _context.Technologies.ToListAsync();
            return Ok(technologies);
        }

        // --- YENİ TEKNOLOJİ OLUŞTURAN ENDPOINT ---
        [HttpPost]
        [Authorize(Roles = "Admin")] // Sadece Admin'ler yeni teknoloji ekleyebilir!
        public async Task<IActionResult> CreateTechnology(TechnologyDto technologyDto)
        {
            // Bu isimde bir teknoloji zaten var mı diye kontrol et
            var technologyExists = await _context.Technologies.AnyAsync(t => t.Name == technologyDto.Name);
            if (technologyExists)
            {
                return BadRequest("Bu teknoloji zaten mevcut.");
            }

            var newTechnology = new Technology
            {
                Name = technologyDto.Name
            };

            await _context.Technologies.AddAsync(newTechnology);
            await _context.SaveChangesAsync();

            return Ok(newTechnology);
        }

        // --- TEKNOLOJİ SİLEN ENDPOINT ---
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteTechnology(int id)
        {
            var technology = await _context.Technologies.FindAsync(id);
            if (technology == null) return NotFound("Teknoloji bulunamadı.");

            // İlişkili kayıtları temizle
            var studentTechs = await _context.StudentTechnologies.Where(st => st.TechnologyId == id).ToListAsync();
            var projectTechs = await _context.ProjectTechnologies.Where(pt => pt.TechnologyId == id).ToListAsync();
            _context.StudentTechnologies.RemoveRange(studentTechs);
            _context.ProjectTechnologies.RemoveRange(projectTechs);

            _context.Technologies.Remove(technology);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }
}