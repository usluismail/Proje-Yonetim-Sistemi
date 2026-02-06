using System;
using ProjectManagement.Api.Entities;

namespace ProjectManagement.Api.DTOs
{
    public class StudentApplicationDto
    {
        public int Id { get; set; } // Bu satır ŞART
        public int StudentId { get; set; }
        public string FirstName { get; set; }
        public string LastName { get; set; }
        public string SchoolNumber { get; set; }
        public ApplicationStatus Status { get; set; }
        public string Email { get; set; }
        public DateTime ApplicationDate { get; set; }
    }
}