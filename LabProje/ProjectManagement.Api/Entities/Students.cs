namespace ProjectManagement.Api.Entities
{
    public class Student
    {
        public int Id { get; set; }
        public string FirstName { get; set; }
        public string LastName { get; set; }
        public string SchoolNumber { get; set; }
        public string Email { get; set; }
        public string PasswordHash { get; set; }
        public AccountStatus AccountStatus { get; set; }
        public string Role { get; set; } // YENİ EKLENEN SATIR
        public ICollection<ProjectApplication> ProjectApplications { get; set; }
        public ICollection<StudentTechnology> StudentTechnologies { get; set; }
    }

    public enum AccountStatus
    {
        Pending,   // Beklemede
        Approved,  // Onaylı
        Rejected   // Reddedilmiş
    }
}