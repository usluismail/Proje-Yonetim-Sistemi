using System;

namespace ProjectManagement.Api.Entities
{
    public class ProjectApplication
    {
        public int Id { get; set; }

        // Hangi öğrencinin başvurduğu
        public int StudentId { get; set; }
        public Student Student { get; set; }

        // Hangi projeye başvurduğu
        public int ProjectId { get; set; }
        public Project Project { get; set; }

        public ApplicationStatus Status { get; set; } = ApplicationStatus.Pending;
        public DateTime ApplicationDate { get; set; }
    }
    public enum ApplicationStatus { Pending = 0, Approved = 1, Rejected = 2 }
}