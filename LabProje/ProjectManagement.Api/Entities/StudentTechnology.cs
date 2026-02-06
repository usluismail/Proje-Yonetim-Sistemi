namespace ProjectManagement.Api.Entities
{
    public class StudentTechnology
    {
        public int StudentId { get; set; }
        public Student Student { get; set; }

        public int TechnologyId { get; set; }
        public Technology Technology { get; set; }
    }
}