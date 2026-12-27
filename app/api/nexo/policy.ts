type Account = { id: string; role: string };
type Course = { id: string; teachers?: string[]; students?: string[]; assignments?: string[] };
type Delivery = { assignment: string; student: string };

export function visibleCourse(user: Account, course: Course) {
  if (user.role === "admin") return true;
  const members = user.role === "docente" ? course.teachers
    : user.role === "estudiante" ? course.students : undefined;
  return Array.isArray(members) && members.includes(user.id);
}

export function visibleDelivery(user: Account, course: Course, row: Delivery) {
  return visibleCourse(user, course) &&
    course.assignments?.includes(row.assignment) && course.students?.includes(row.student) &&
    (user.role !== "estudiante" || row.student === user.id);
}
