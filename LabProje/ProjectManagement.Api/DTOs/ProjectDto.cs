using System;
using System.Collections.Generic;

namespace ProjectManagement.Api.DTOs
{
    public class ProjectDto
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Description { get; set; }
        public DateTime Deadline { get; set; }

        // Projeye ait teknolojilerin sadece isimlerini frontend'e göndermek için
        public List<string> Technologies { get; set; }

        // Projeye yapılan toplam başvuru sayısı
        public int ApplicationCount { get; set; }
    }
}