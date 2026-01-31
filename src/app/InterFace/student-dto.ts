export interface StudentDto {
     id :number,
     userName :  string ,
     email :  string,
     grade : string ,
     phoneNumber :  string ,
     parentNumber :  string,
     // userId: number;  
}
export interface StudentExamResultDTO {
  examId: number;
 id: number;
  score: number;
  submittedAt: string;
  examTitle: string;
  studentId: number;
  studentName: string;
}
 