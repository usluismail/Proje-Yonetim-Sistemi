using ProjectManagement.Api.Entities;

namespace ProjectManagement.Api.DTOs
{
    public class StudentRegisterDto
    {
        public string FirstName { get; set; }
        public string LastName { get; set; }
        public string SchoolNumber { get; set; }
        public string Email { get; set; }
        public string Password { get; set; }
        public List<int> TechnologyIds { get; set; } // YENİ EKLENEN SATIR
        public AccountStatus AccountStatus { get; set; }
    }
}