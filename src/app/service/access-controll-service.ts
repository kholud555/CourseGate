import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AcademicStructureDTO, AccessControlDTO, StudentPermissionsDTO } from '../InterFace/access-control-dto';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AccessControlService {
  private apiUrl = 'http://localhost:5292/api/Access';

  constructor(private http: HttpClient) {}

  // ✅ Grant
  grantAccess(dto: AccessControlDTO): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/GrantAccess`, dto);
  }

  // ✅ Revoke
  revokeAccess(dto: AccessControlDTO) {
    return this.http.request('DELETE', `${this.apiUrl}/Revoke`, { body: dto });
  }

  // ✅ Get Permissions
  getStudentPermissions(studentId: number, includeNames = false): Observable<StudentPermissionsDTO> {
    return this.http.get<StudentPermissionsDTO>(
      `${this.apiUrl}/student/${studentId}?IncludedNames=${includeNames}`
    );
  }
// ✅ Get Structure Of Grade For Student (by Subject + GradeName)
  getStructureOfGrade(subjectId: number, gradeName: string): Observable<AcademicStructureDTO> {
    return this.http.get<AcademicStructureDTO>(
      `${this.apiUrl}/StructureOfGrade?subjectId=${subjectId}&gradeName=${encodeURIComponent(gradeName)}`
    );
  }
}
