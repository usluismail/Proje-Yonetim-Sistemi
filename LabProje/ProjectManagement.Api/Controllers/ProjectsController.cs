using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProjectManagement.Api.Data;
using ProjectManagement.Api.DTOs;
using ProjectManagement.Api.Entities;

namespace ProjectManagement.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ProjectsController : ControllerBase
    {
        private readonly ProjectManagementDbContext _context;

        public ProjectsController(ProjectManagementDbContext context)
        {
            _context = context;
        }

        // --- TÜM PROJELERİ LİSTELEYEN ENDPOINT ---
        [HttpGet]
        [Authorize]
        [HttpGet]
        [AllowAnonymous] // Herkesin projelere bakabilmesi için
        public async Task<IActionResult> GetAllProjects([FromQuery] string? searchTerm = null, [FromQuery] int? technologyId = null, [FromQuery] string? durationFilter = null)
        {
            var query = _context.Projects.AsQueryable();

            // Arama filtresi
            if (!string.IsNullOrWhiteSpace(searchTerm))
            {
                // GÜNCELLEME: Aramayı büyük/küçük harf duyarsız hale getirdik.
                var searchTermLower = searchTerm.ToLower();
                query = query.Where(p =>
                    p.Name.ToLower().Contains(searchTermLower) ||
                    p.Description.ToLower().Contains(searchTermLower));
            }

            // Teknoloji filtresi
            if (technologyId.HasValue && technologyId.Value > 0)
            {
                query = query.Where(p => p.ProjectTechnologies.Any(pt => pt.TechnologyId == technologyId.Value));
            }

            // Süre filtresi
            if (!string.IsNullOrWhiteSpace(durationFilter))
            {
                // GÜNCELLEME: Sunucu saat dilimi farklarından etkilenmemek için UtcNow kullandık.
                var now = DateTime.UtcNow;
                switch (durationFilter.ToLower()) // Gelen parametreyi de küçük harfe çevirmek daha güvenlidir.
                {
                    case "this_month":
                        query = query.Where(p => p.Deadline.Year == now.Year && p.Deadline.Month == now.Month);
                        break;
                    case "next_3_months":
                        query = query.Where(p => p.Deadline > now && p.Deadline <= now.AddMonths(3));
                        break;
                    case "long_term":
                        query = query.Where(p => p.Deadline > now.AddMonths(3));
                        break;
                }
            }

            // Sonuçları DTO'ya dönüştürerek veritabanından çekme
            // GÜNCELLEME: Sorguyu daha okunaklı hale getirdik ve en başta Include eklemek yerine
            // doğrudan Select ile DTO'ya dönüştürmek, Entity Framework Core'un ihtiyaç duyduğu veriyi
            // otomatik olarak çekmesini sağlar ve genellikle daha performanslıdır.
            var projectsDto = await query
                .Select(p => new ProjectDto
                {
                    Id = p.Id,
                    Name = p.Name,
                    Description = p.Description,
                    Deadline = p.Deadline,
                    Technologies = p.ProjectTechnologies.Select(pt => pt.Technology.Name).ToList(),
                    ApplicationCount = p.ProjectApplications.Count
                })
                .ToListAsync();

            return Ok(projectsDto);
        }
        // --- TEK BİR PROJENİN DETAYLARINI GETİREN ENDPOINT ---
        [HttpGet("{id}")]
        [Authorize]
        public async Task<IActionResult> GetProjectById(int id)
        {
            var project = await _context.Projects
                .Include(p => p.ProjectTechnologies)
                .ThenInclude(pt => pt.Technology)
                .Include(p => p.ProjectApplications)
                .ThenInclude(pa => pa.Student)
                .Where(p => p.Id == id)
                .Select(p => new // Detaylı bir DTO oluşturuyoruz
                {
                    p.Id,
                    p.Name,
                    p.Description,
                    p.Deadline,
                    Technologies = p.ProjectTechnologies.Select(pt => pt.Technology.Name).ToList(),
                    Applicants = p.ProjectApplications.Select(pa => new
                    {
                        pa.Student.Id,
                        pa.Student.FirstName,
                        pa.Student.LastName
                    }).ToList()
                })
                .FirstOrDefaultAsync();

            if (project == null)
            {
                return NotFound("Proje bulunamadı.");
            }

            return Ok(project);
        }
        // --- YENİ PROJE OLUŞTURAN ENDPOINT ---
        [HttpPost]
        [Authorize(Roles = "Admin")] // Sadece Admin'ler yeni proje oluşturabilir!
        public async Task<IActionResult> CreateProject(ProjectCreateDto projectDto)
        {
            // Gelen DTO verisinden yeni bir Project entity'si oluşturuyoruz.
            var newProject = new Project
            {
                Name = projectDto.Name,
                Description = projectDto.Description,
                Deadline = projectDto.Deadline
            };

            await _context.Projects.AddAsync(newProject);
            await _context.SaveChangesAsync();

            // Teknolojileri ekle
            if (projectDto.TechnologyIds != null && projectDto.TechnologyIds.Any())
            {
                foreach (var techId in projectDto.TechnologyIds)
                {
                    _context.ProjectTechnologies.Add(new ProjectTechnology
                    {
                        ProjectId = newProject.Id,
                        TechnologyId = techId
                    });
                }
                await _context.SaveChangesAsync();
            }

            var result = new ProjectDto
            {
                Id = newProject.Id,
                Name = newProject.Name,
                Description = newProject.Description,
                Deadline = newProject.Deadline,
                Technologies = await _context.ProjectTechnologies
                    .Where(pt => pt.ProjectId == newProject.Id)
                    .Select(pt => pt.Technology.Name)
                    .ToListAsync(),
                ApplicationCount = 0
            };

            return CreatedAtAction(nameof(GetAllProjects), new { id = newProject.Id }, result);
        }
        // --- PROJE BİLGİSİ GÜNCELLEYEN ENDPOINT ---
        [HttpPut("{id}")] // PUT /api/projects/5 gibi bir adrese istek atılacak
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateProject(int id, ProjectCreateDto projectDto)
        {
            // 1. Güncellenecek projeyi ID'sine göre veritabanında bul.
            var projectToUpdate = await _context.Projects.FindAsync(id);

            if (projectToUpdate == null)
            {
                // Eğer o ID'de bir proje yoksa, 404 Not Found hatası dön.
                return NotFound();
            }

            // 2. Gelen DTO'daki yeni bilgilerle mevcut projenin alanlarını güncelle.
            projectToUpdate.Name = projectDto.Name;
            projectToUpdate.Description = projectDto.Description;
            projectToUpdate.Deadline = projectDto.Deadline;

            // 3. Teknolojileri senkronize et
            if (projectDto.TechnologyIds != null)
            {
                var existingTechs = await _context.ProjectTechnologies
                    .Where(pt => pt.ProjectId == id)
                    .ToListAsync();
                _context.ProjectTechnologies.RemoveRange(existingTechs);

                foreach (var techId in projectDto.TechnologyIds)
                {
                    _context.ProjectTechnologies.Add(new ProjectTechnology
                    {
                        ProjectId = id,
                        TechnologyId = techId
                    });
                }
            }

            // 4. Değişiklikleri veritabanına kaydet.
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // --- PROJE SİLEN ENDPOINT ---
        [HttpDelete("{id}")] // DELETE /api/projects/5 gibi bir adrese istek atılacak
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteProject(int id)
        {
            // 1. Silinecek projeyi ilişkili kayıtlarıyla birlikte bul.
            var projectToDelete = await _context.Projects
                .Include(p => p.ProjectApplications)
                .Include(p => p.ProjectTechnologies)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (projectToDelete == null)
            {
                return NotFound();
            }

            // 2. İlişkili kayıtları sil.
            _context.ProjectApplications.RemoveRange(projectToDelete.ProjectApplications);
            _context.ProjectTechnologies.RemoveRange(projectToDelete.ProjectTechnologies);

            // 3. Projeyi veritabanından silmek üzere işaretle.
            _context.Projects.Remove(projectToDelete);

            // 3. Değişikliği veritabanına kaydet.
            await _context.SaveChangesAsync();

            // 4. Başarılı silme işlemi için 204 No Content cevabı dön.
            return NoContent();
        }
        // --- BİR PROJEYE TEKNOLOJİ EKLEYEN ENDPOINT ---
        [HttpPost("{projectId}/technologies")] // POST /api/projects/1/technologies
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> AddTechnologyToProject(int projectId, AddTechnologyToProjectDto dto)
        {
            // Gerekli kontrolleri yapıyoruz
            var project = await _context.Projects.FindAsync(projectId);
            if (project == null) return NotFound("Proje bulunamadı.");

            var technology = await _context.Technologies.FindAsync(dto.TechnologyId);
            if (technology == null) return NotFound("Teknoloji bulunamadı.");

            // Bu teknoloji bu projeye daha önce eklenmiş mi?
            var existingLink = await _context.ProjectTechnologies
                .FirstOrDefaultAsync(pt => pt.ProjectId == projectId && pt.TechnologyId == dto.TechnologyId);

            if (existingLink != null)
            {
                return BadRequest("Bu teknoloji projede zaten mevcut.");
            }

            // Yeni bağlantıyı oluştur ve kaydet
            var newProjectTechnology = new ProjectTechnology
            {
                ProjectId = projectId,
                TechnologyId = dto.TechnologyId
            };

            await _context.ProjectTechnologies.AddAsync(newProjectTechnology);
            await _context.SaveChangesAsync();

            return Ok("Teknoloji projeye başarıyla eklendi.");
        }

        // --- BİR PROJEDEN TEKNOLOJİ SİLEN ENDPOINT ---
        [HttpDelete("{projectId}/technologies/{technologyId}")] // DELETE /api/projects/1/technologies/1
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RemoveTechnologyFromProject(int projectId, int technologyId)
        {
            // Silinecek bağlantıyı bul
            var linkToDelete = await _context.ProjectTechnologies
                .FirstOrDefaultAsync(pt => pt.ProjectId == projectId && pt.TechnologyId == technologyId);

            if (linkToDelete == null)
            {
                return NotFound("Proje ile teknoloji arasında böyle bir bağlantı bulunamadı.");
            }

            // Bağlantıyı sil ve kaydet
            _context.ProjectTechnologies.Remove(linkToDelete);
            await _context.SaveChangesAsync();

            return NoContent(); // Silme işleminde 'NoContent' döndürmek yaygındır
        }
        // --- ÖĞRENCİNİN PROJEYE BAŞVURDUĞU ENDPOINT ---
        [HttpPost("{projectId}/apply")] // POST /api/projects/1/apply gibi bir adrese istek atılacak
        [Authorize(Roles = "Student")] // Sadece rolü "Student" olanlar başvurabilir!
        public async Task<IActionResult> ApplyToProject(int projectId)
        {
            // Adım 1: Giriş yapmış öğrencinin ID'sini token'dan al.
            var studentIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            if (studentIdClaim == null)
            {
                return Unauthorized(); // Bu normalde [Authorize] yüzünden olmaz, ama bir güvenlik kontrolü.
            }
            int studentId = int.Parse(studentIdClaim.Value);

            // Adım 2: Başvurulan projenin veritabanında var olup olmadığını kontrol et.
            var project = await _context.Projects.FirstOrDefaultAsync(p => p.Id == projectId);
            if (project == null)
            {
                return NotFound("Başvurmak istediğiniz proje bulunamadı.");
            }

            // Adım 2.5: Projenin bitiş tarihi geçmiş mi kontrol et.
            if (project.Deadline < DateTime.UtcNow)
            {
                return BadRequest("Bu projenin başvuru süresi dolmuştur.");
            }

            // Adım 3: Öğrencinin bu projeye daha önce başvurup başvurmadığını kontrol et.
            var alreadyApplied = await _context.ProjectApplications
                .AnyAsync(pa => pa.StudentId == studentId && pa.ProjectId == projectId);
            if (alreadyApplied)
            {
                return BadRequest("Bu projeye zaten başvurdunuz.");
            }

            // Adım 4: Öğrencinin aktif başvuru sayısını kontrol et (sadece Pending + Approved sayılır).
            var applicationCount = await _context.ProjectApplications
                .CountAsync(pa => pa.StudentId == studentId && 
                    (pa.Status == ApplicationStatus.Pending || pa.Status == ApplicationStatus.Approved));
            if (applicationCount >= 3)
            {
                return BadRequest("Başvuru limitinize ulaştınız. En fazla 3 aktif başvurunuz olabilir.");
            }

            // Adım 5: Tüm kontrollerden geçtiyse, başvuruyu oluştur.
            var newApplication = new ProjectApplication
            {
                StudentId = studentId,
                ProjectId = projectId,
                ApplicationDate = DateTime.UtcNow
            };

            await _context.ProjectApplications.AddAsync(newApplication);
            await _context.SaveChangesAsync();

            return Ok("Projeye başarıyla başvurdunuz.");
        }

        // --- ÖĞRENCİNİN BAŞVURUSUNU İPTAL ETTİĞİ ENDPOINT ---
        [HttpDelete("{projectId}/apply")]
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> CancelApplication(int projectId)
        {
            var studentIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            if (studentIdClaim == null) return Unauthorized();
            int studentId = int.Parse(studentIdClaim.Value);

            var application = await _context.ProjectApplications
                .FirstOrDefaultAsync(pa => pa.StudentId == studentId && pa.ProjectId == projectId && pa.Status == ApplicationStatus.Pending);

            if (application == null)
                return NotFound("Aktif başvuru bulunamadı veya başvuru iptal edilemez.");

            _context.ProjectApplications.Remove(application);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // Controllers/ProjectsController.cs

        [HttpGet("{projectId}/applications")]
        public async Task<ActionResult<IEnumerable<StudentApplicationDto>>> GetProjectApplications(int projectId)
        {
            var projectExists = await _context.Projects.AnyAsync(p => p.Id == projectId);
            if (!projectExists)
            {
                return NotFound("Proje bulunamadı.");
            }

            // ÇOK ÖNEMLİ: Bu satırın yorum satırı OLMADIĞINDAN emin ol. 
            // Bu satır olmazsa pa.Student null olur ve kodun alt kısmı hata verir.
            var applications = await _context.ProjectApplications
                .Include(pa => pa.Student)
                .Where(pa => pa.ProjectId == projectId)
                .Select(pa => new StudentApplicationDto
                {
                    // Frontend'in çökmemesi ve işlemler için gereken Başvurunun KENDİ ID'si
                    Id = pa.Id,
                    

                    // Butonların görünmesi için gereken Status
                    Status = pa.Status,

                    // Senin kodunda olan ve çalışan StudentId ataması
                    StudentId = pa.Student.Id,

                    // Diğer öğrenci bilgileri
                    FirstName = pa.Student.FirstName,
                    LastName = pa.Student.LastName,
                    SchoolNumber = pa.Student.SchoolNumber,
                    Email = pa.Student.Email,
                    ApplicationDate = pa.ApplicationDate
                })
                .ToListAsync();

            return Ok(applications);
        }
    }
}