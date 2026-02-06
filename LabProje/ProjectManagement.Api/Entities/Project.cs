using System;

namespace ProjectManagement.Api.Entities
{
    public class Project
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Description { get; set; }
        public DateTime Deadline { get; set; }
        public ICollection<ProjectApplication> ProjectApplications { get; set; }
        public ICollection<ProjectTechnology> ProjectTechnologies { get; set; }
    }
}