using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProjectManagement.Api.Data; // Kendi DbContext'inin namespace'i
using ProjectManagement.Api.Entities; // Kendi Entity'lerinin namespace'i
using System.Threading.Tasks;

namespace ProjectManagement.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // Bu işlemleri sadece giriş yapmış kullanıcılar yapabilir
    public class ApplicationsController : ControllerBase
    {
        private readonly ProjectManagementDbContext _context;

        public ApplicationsController(ProjectManagementDbContext context)
        {
            _context = context;
        }

        // --- BAŞVURUYU ONAYLAMA ENDPOINT'İ ---
        // PUT: api/applications/{id}/approve
        [HttpPut("{id}/approve")]
        public async Task<IActionResult> ApproveApplication(int id)
        {
            // Veritabanında ilgili başvuruyu bul
            var application = await _context.ProjectApplications.FindAsync(id);

            if (application == null)
            {
                return NotFound("Başvuru bulunamadı.");
            }

            // Durumunu "Onaylandı" olarak güncelle
            application.Status = ApplicationStatus.Approved;
            await _context.SaveChangesAsync();

            return NoContent(); // Başarılı olduğunu bildir
        }

        // --- BAŞVURUYU REDDETME ENDPOINT'İ ---
        // PUT: api/applications/{id}/reject
        [HttpPut("{id}/reject")]
        public async Task<IActionResult> RejectApplication(int id)
        {
            // Veritabanında ilgili başvuruyu bul
            var application = await _context.ProjectApplications.FindAsync(id);

            if (application == null)
            {
                return NotFound("Başvuru bulunamadı.");
            }

            // Durumunu "Reddedildi" olarak güncelle
            application.Status = ApplicationStatus.Rejected;
            await _context.SaveChangesAsync();

            return NoContent(); // Başarılı olduğunu bildir
        }
    }
}