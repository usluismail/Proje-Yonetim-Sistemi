using System;
using ProjectManagement.Api.Entities;

namespace ProjectManagement.Api.DTOs
{
    public class MyApplicationDto
    {
        public int Id { get; set; }
        public int ProjectId { get; set; }
        public string ProjectName { get; set; }
        public string ProjectDescription { get; set; }
        public DateTime ApplicationDate { get; set; }
        public ApplicationStatus Status { get; set; }
    }
}