using System;

namespace ProjectManagement.Api.DTOs
{
    public class ProjectCreateDto
    {
        public string Name { get; set; }
        public string Description { get; set; }
        public DateTime Deadline { get; set; }
        public List<int>? TechnologyIds { get; set; }
    }
}