import React, { useState, useEffect } from "react";
import api from "../api";
import "./StudentInfo.css";

function StudentInfo() {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = students.filter(student =>
        student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (student.college && student.college.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredStudents(filtered);
    } else {
      setFilteredStudents(students);
    }
  }, [searchTerm, students]);

  const fetchStudents = async () => {
    try {
      const response = await api.get(`/students?college=${user.college}`);
      // Enrich with application data
      const enrichedStudents = await Promise.all(response.data.map(async (student) => {
        try {
          const appsResponse = await api.get(`/applications/${student.id}`);
          return {
            ...student,
            applications: appsResponse.data,
            totalApplications: appsResponse.data.length,
            companiesList: appsResponse.data.map(a => a.company_name).join(', ')
          };
        } catch {
          return { ...student, applications: [], totalApplications: 0, companiesList: 'None' };
        }
      }));
      setStudents(enrichedStudents);
      setFilteredStudents(enrichedStudents);
    } catch (err) {
      console.error("Error fetching students:", err);
    }
  };

  const handleViewApplications = (student) => {
    setSelectedStudent(student);
    setShowDetailsModal(true);
  };

  const getStatusColor = (status) => {
    const colors = {
      applied: "#007bff",
      shortlisted: "#ffc107",
      interview: "#ff9800",
      rejected: "#dc3545",
      selected: "#28a745",
    };
    return colors[status] || "#6c757d";
  };

  return (
    <div className="student-info-container">
      <div className="student-header">
        <h2>Student Information</h2>
        <input
          type="text"
          placeholder="Search students by name, email, or college..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>

      <div className="student-stats">
        <div className="stat-box">
          <h3>{filteredStudents.length}</h3>
          <p>Total Students</p>
        </div>
      </div>

      <div className="student-table-container">
        {filteredStudents.length === 0 ? (
          <p className="no-data">No students found</p>
        ) : (
          <table className="student-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Pass Out Year</th>
                <th>Applications</th>
                <th>Companies Applied</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => (
                <tr key={student.id}>
                  <td>{student.id}</td>
                  <td>{student.name}</td>
                  <td>{student.email}</td>
                  <td>{student.department || "N/A"}</td>
                  <td>{student.pass_out_year || "N/A"}</td>
                  <td>{student.totalApplications || 0}</td>
                  <td>
                    <div className="companies-preview" title={student.companiesList}>
                      {student.companiesList || "None"}
                    </div>
                  </td>
                  <td>
                    <button 
                      className="view-apps-btn" 
                      onClick={() => handleViewApplications(student)}
                      disabled={!student.applications || student.applications.length === 0}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Application Details Modal */}
      {showDetailsModal && selectedStudent && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedStudent.name}'s Applications</h3>
              <button className="btn-close" onClick={() => setShowDetailsModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {selectedStudent.applications && selectedStudent.applications.length > 0 ? (
                <div className="applications-list">
                  {selectedStudent.applications.map((app, index) => (
                    <div key={index} className="application-item">
                      <div className="app-header">
                        <h4>{app.company_name}</h4>
                        <span 
                          className="status-badge"
                          style={{ background: getStatusColor(app.status) }}
                        >
                          {app.status}
                        </span>
                      </div>
                      <div className="app-details">
                        <p><strong>Role:</strong> {app.role}</p>
                        <p><strong>Location:</strong> {app.location || "N/A"}</p>
                        <p><strong>Applied Date:</strong> {new Date(app.applied_date).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-applications">No applications yet</p>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowDetailsModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentInfo;
