using System.Collections.Generic;

namespace ProjectManagement.Api.Entities
{
    public class Technology
    {
        public int Id { get; set; }
        public string Name { get; set; }

        // İlişkiler için navigasyon özellikleri
        public ICollection<StudentTechnology> StudentTechnologies { get; set; }
        public ICollection<ProjectTechnology> ProjectTechnologies { get; set; }
    }
}