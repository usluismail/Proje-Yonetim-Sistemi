
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using ProjectManagement.Api.Data;
using ProjectManagement.Api.DTOs;
using ProjectManagement.Api.Entities;


namespace ProjectManagement.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")] // Bu, URL'nin /api/students olmasını sağlar
    public class StudentsController : ControllerBase
    {
        // Veritabanı yöneticimizi (DbContext) buraya çağırıyoruz.
        private readonly ProjectManagementDbContext _context;
            private readonly IConfiguration _configuration;


        // Bu 'constructor' metodu sayesinde .NET, bizim için DbContext'i otomatik olarak temin eder.
        // Buna "Dependency Injection" denir.
        public StudentsController(ProjectManagementDbContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration; // Bu satırı ekle
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register(StudentRegisterDto dto)
        {
            // Email adresi zaten var mı diye kontrol edelim (ekstra güvenlik)
            if (await _context.Students.AnyAsync(s => s.Email == dto.Email))
            {
                return BadRequest("Bu email adresi zaten kullanılıyor.");
            }

            string hashedPassword = BCrypt.Net.BCrypt.HashPassword(dto.Password);

            var newStudent = new Student
            {
                FirstName = dto.FirstName,
                LastName = dto.LastName,
                SchoolNumber = dto.SchoolNumber,
                Email = dto.Email,
                PasswordHash = hashedPassword,
                AccountStatus = AccountStatus.Pending,
                Role = "Student"
            };

            // Önce öğrenciyi veritabanına ekleyip kaydediyoruz ki bir ID'si oluşsun.
            await _context.Students.AddAsync(newStudent);
            await _context.SaveChangesAsync();

            // --- YENİ EKLENEN BÖLÜM ---
            // Eğer frontend'den bir teknoloji listesi geldiyse...
            if (dto.TechnologyIds != null && dto.TechnologyIds.Any())
            {
                foreach (var techId in dto.TechnologyIds)
                {
                    var studentTechnology = new StudentTechnology
                    {
                        StudentId = newStudent.Id, // Yeni oluşturulan öğrencinin ID'si
                        TechnologyId = techId
                    };
                    await _context.StudentTechnologies.AddAsync(studentTechnology);
                }
                // Tüm teknoloji bağlantılarını tek seferde veritabanına kaydediyoruz.
                await _context.SaveChangesAsync();
            }
            // --- YENİ BÖLÜMÜN SONU ---

            return Ok(newStudent);
        }
        [HttpPost("login")]
        public async Task<IActionResult> Login(StudentLoginDto loginDto)
        {
            // 1. Adım: Kullanıcıyı email adresine göre veritabanında bul.
            var user = await _context.Students.FirstOrDefaultAsync(s => s.Email == loginDto.Email);
            if (user == null)
            {
                return Unauthorized("Geçersiz email veya şifre."); // Kullanıcı bulunamadı.
            }

            // 2. Adım: Kullanıcının girdiği şifre ile veritabanındaki hash'lenmiş şifreyi karşılaştır.
            // Daha önce yaşadığımız sorunu aşmak için tam adını kullanalım:
            bool isPasswordValid = BCrypt.Net.BCrypt.Verify(loginDto.Password, user.PasswordHash);
            if (!isPasswordValid)
            {
                return Unauthorized("Geçersiz email veya şifre."); // Şifre yanlış.
            }

            // 3. Adım: Proje gereksinimi! Admin tarafından onaylanmış mı diye kontrol et.
            if (user.AccountStatus == AccountStatus.Pending)
            {
                return Unauthorized(new { message = "Hesabınız henüz admin tarafından onaylanmamıştır. Lütfen bekleyiniz.", status = "Pending" });
            }
            if (user.AccountStatus == AccountStatus.Rejected)
            {
                return Unauthorized(new { message = "Hesabınız admin tarafından reddedilmiştir.", status = "Rejected" });
            }

            // 4. Adım: Tüm kontrollerden geçtiyse, kullanıcı için bir JWT oluştur.
            var token = GenerateJwtToken(user);

            // 5. Adım: Oluşturulan token'ı kullanıcıya geri dön.
            return Ok(new { token = token });
        }
        [HttpGet("profile")]
        [Authorize]
        public async Task<IActionResult> GetMyProfile()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            if (userIdClaim == null) return Unauthorized();

            int userId = int.Parse(userIdClaim.Value);

            var student = await _context.Students
                .Include(s => s.StudentTechnologies)
                    .ThenInclude(st => st.Technology)
                .Where(s => s.Id == userId)
                .Select(s => new {
                    s.Id,
                    s.FirstName,
                    s.LastName,
                    s.SchoolNumber,
                    s.Email,
                    s.AccountStatus,
                    s.Role,
                    Technologies = s.StudentTechnologies
                        .Select(st => new { st.Technology.Id, st.Technology.Name })
                        .ToList()
                })
                .FirstOrDefaultAsync();

            if (student == null) return NotFound("Kullanıcı bulunamadı.");

            return Ok(student);
        }
        [HttpGet("all")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllStudents()
        {
            var students = await _context.Students
                .Include(s => s.StudentTechnologies)
                    .ThenInclude(st => st.Technology)
                .OrderByDescending(s => s.Id)
                .Select(s => new {
                    s.Id,
                    s.FirstName,
                    s.LastName,
                    s.SchoolNumber,
                    s.Email,
                    s.AccountStatus,
                    s.Role,
                    Technologies = s.StudentTechnologies
                        .Select(st => st.Technology.Name)
                        .ToList()
                })
                .ToListAsync();

            return Ok(students);
        }


        [HttpGet("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetStudentById(int id)
        {
            var student = await _context.Students
                .Include(s => s.StudentTechnologies)
                    .ThenInclude(st => st.Technology)
                .Where(s => s.Id == id)
                .Select(s => new {
                    s.Id,
                    s.FirstName,
                    s.LastName,
                    s.SchoolNumber,
                    s.Email,
                    s.AccountStatus,
                    s.Role,
                    Technologies = s.StudentTechnologies
                        .Select(st => st.Technology.Name)
                        .ToList()
                })
                .FirstOrDefaultAsync();

            if (student == null)
                return NotFound("Öğrenci bulunamadı.");

            return Ok(student);
        }

        private string GenerateJwtToken(Student student)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            var key = Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]);

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(new[]
                {
            new Claim(ClaimTypes.NameIdentifier, student.Id.ToString()),
            new Claim(ClaimTypes.Email, student.Email),
            new Claim(ClaimTypes.Role, student.Role),
            new Claim("name", student.FirstName + " " + student.LastName)
        }),
                Expires = DateTime.UtcNow.AddHours(1), // Token 1 saat geçerli olacak
                Issuer = _configuration["Jwt:Issuer"],
                Audience = _configuration["Jwt:Audience"],
                SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }
        // --- ÖĞRENCİ HESABINI ONAYLAYAN ENDPOINT ---
        [HttpPut("{id}/approve")] // PUT /api/students/5/approve gibi bir adrese istek atılacak
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ApproveStudent(int id)
        {
            // 1. Onaylanacak öğrenciyi ID'sine göre veritabanında bul.
            var student = await _context.Students.FindAsync(id);
            if (student == null)
            {
                return NotFound("Öğrenci bulunamadı.");
            }

            // 2. Durumunu 'Approved' olarak güncelle.
            student.AccountStatus = AccountStatus.Approved;

            // 3. Değişiklikleri kaydet.
            await _context.SaveChangesAsync();

            // 4. Başarılı olduğunu belirt.
            return NoContent();
        }

        // --- ÖĞRENCİ HESABINI REDDEDEN ENDPOINT ---
        [HttpPut("{id}/reject")] // PUT /api/students/5/reject gibi bir adrese istek atılacak
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RejectStudent(int id)
        {
            // 1. Reddedilecek öğrenciyi ID'sine göre veritabanında bul.
            var student = await _context.Students.FindAsync(id);
            if (student == null)
            {
                return NotFound("Öğrenci bulunamadı.");
            }

            // 2. Durumunu 'Rejected' olarak güncelle.
            student.AccountStatus = AccountStatus.Rejected;

            // 3. Değişiklikleri kaydet.
            await _context.SaveChangesAsync();

            // 4. Başarılı olduğunu belirt.
            return NoContent();
        }
        // --- GİRİŞ YAPAN ÖĞRENCİNİN KENDİ PROFİLİNE TEKNOLOJİ EKLEMESİ ---
        [HttpPost("my-technologies")] // POST /api/students/my-technologies
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> AddTechnologyToStudent(AddTechnologyDto dto)
        {
            // Giriş yapmış öğrencinin ID'sini token'dan alıyoruz
            var studentIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            int studentId = int.Parse(studentIdClaim.Value);

            // Teknoloji var mı diye kontrol et
            var technology = await _context.Technologies.FindAsync(dto.TechnologyId);
            if (technology == null) return NotFound("Teknoloji bulunamadı.");

            // Bu teknoloji bu öğrenciye daha önce eklenmiş mi?
            var existingLink = await _context.StudentTechnologies
                .FirstOrDefaultAsync(st => st.StudentId == studentId && st.TechnologyId == dto.TechnologyId);

            if (existingLink != null)
            {
                return BadRequest("Bu teknoloji profilinizde zaten mevcut.");
            }

            // Yeni bağlantıyı oluştur ve kaydet
            var newStudentTechnology = new StudentTechnology
            {
                StudentId = studentId,
                TechnologyId = dto.TechnologyId
            };

            await _context.StudentTechnologies.AddAsync(newStudentTechnology);
            await _context.SaveChangesAsync();

            return Ok("Teknoloji profilinize başarıyla eklendi.");
        }

        // --- GİRİŞ YAPAN ÖĞRENCİNİN KENDİ PROFİLİNDEN TEKNOLOJİ SİLMESİ ---
        [HttpDelete("my-technologies/{technologyId}")] // DELETE /api/students/my-technologies/1
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> RemoveTechnologyFromStudent(int technologyId)
        {
            // Giriş yapmış öğrencinin ID'sini token'dan alıyoruz
            var studentIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            int studentId = int.Parse(studentIdClaim.Value);

            // Silinecek bağlantıyı bul
            var linkToDelete = await _context.StudentTechnologies
                .FirstOrDefaultAsync(st => st.StudentId == studentId && st.TechnologyId == technologyId);

            if (linkToDelete == null)
            {
                return NotFound("Profilinizde böyle bir teknoloji bulunamadı.");
            }

            // Bağlantıyı sil ve kaydet
            _context.StudentTechnologies.Remove(linkToDelete);
            await _context.SaveChangesAsync();

            return NoContent();
        }
        // --- GİRİŞ YAPAN ÖĞRENCİNİN KENDİ TEKNOLOJİLERİNİ GETİREN ENDPOINT ---
        [HttpGet("my-technologies")]
        public async Task<IActionResult> GetStudentTechnologies()
        {
            var studentIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            int studentId = int.Parse(studentIdClaim.Value);

            var technologies = await _context.StudentTechnologies
                .Where(st => st.StudentId == studentId)
                .Include(st => st.Technology)
                .Select(st => new { st.Technology.Id, st.Technology.Name }) // Sadece ID ve Name'i DTO gibi döndür
                .ToListAsync();

            return Ok(technologies);
        }
        // --- GİRİŞ YAPAN ÖĞRENCİNİN KENDİ BAŞVURULARINI GETİREN ENDPOINT ---
        [HttpGet("my-applications")]
        [Authorize(Roles = "Student")] // Sadece rolü "Student" olanlar görebilir!
        public async Task<IActionResult> GetMyApplications()
        {
            // Adım 1: Giriş yapmış öğrencinin ID'sini token'dan al.
            var studentIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            if (studentIdClaim == null)
            {
                return Unauthorized();
            }
            int studentId = int.Parse(studentIdClaim.Value);

            // Adım 2: Öğrencinin başvurularını, başvurduğu projenin bilgileriyle birlikte çek.
            var applications = await _context.ProjectApplications
                .Where(pa => pa.StudentId == studentId)
                .Include(pa => pa.Project) // Başvuruyla ilişkili Project nesnesini de yükle!
                .Select(pa => new MyApplicationDto
                {
                    Id = pa.Id,
                    ProjectId = pa.ProjectId,
                    ProjectName = pa.Project.Name,
                    ProjectDescription = pa.Project.Description,
                    ApplicationDate = pa.ApplicationDate,
                    Status = pa.Status
                })
                .ToListAsync();

            return Ok(applications);
        }
    }
}