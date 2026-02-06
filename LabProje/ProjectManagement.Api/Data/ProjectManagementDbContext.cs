using Microsoft.EntityFrameworkCore;
using ProjectManagement.Api.Entities;

namespace ProjectManagement.Api.Data
{
    public class ProjectManagementDbContext : DbContext
    {
        public ProjectManagementDbContext(DbContextOptions<ProjectManagementDbContext> options) : base(options)
        {
        }

        public DbSet<Student> Students { get; set; }
        public DbSet<Project> Projects { get; set; }
        public DbSet<ProjectApplication> ProjectApplications { get; set; }
        public DbSet<Technology> Technologies { get; set; } // YENİ
        public DbSet<StudentTechnology> StudentTechnologies { get; set; } // YENİ
        public DbSet<ProjectTechnology> ProjectTechnologies { get; set; } // YENİ

        // Bağlantı tabloları için birleşik anahtarları yapılandırıyoruz
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // StudentTechnology tablosu için
            modelBuilder.Entity<StudentTechnology>()
                .HasKey(st => new { st.StudentId, st.TechnologyId });

            // ProjectTechnology tablosu için
            modelBuilder.Entity<ProjectTechnology>()
                .HasKey(pt => new { pt.ProjectId, pt.TechnologyId });
        }
    }
}