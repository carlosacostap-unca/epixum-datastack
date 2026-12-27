import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { createServerClient } from '@/lib/pocketbase-server';
import fs from 'fs';
import path from 'path';

function parseCSVLine(line: string) {
  // Simple CSV parser for this specific format
  const parts = line.split(',');
  return parts.map(p => p.trim());
}

export async function GET(request: Request) {
  const pb = await createServerClient();
  const account = pb.authStore.record;
  if (!account || account.collectionName !== "users" || !account.verified || account.role !== "admin") {
    return NextResponse.json({ error: "Se requiere una sesión de administrador verificada." }, { status: 403 });
  }
  if (request.headers.get("X-Confirm-Import") !== "students") {
    return NextResponse.json({ error: "Confirmá la importación de estudiantes." }, { status: 400 });
  }

  const courseId = 'kvwxjfthck7ciuy';
  const csvPath = path.resolve(process.cwd(), 'data', 'PRUEBA.csv');
  
  if (!fs.existsSync(csvPath)) {
    return NextResponse.json({ error: 'CSV file not found' }, { status: 404 });
  }

  const csvContent = fs.readFileSync(csvPath, 'utf-8');
  const lines = csvContent.split('\n').filter(line => line.trim() !== '');
  
  // Skip header
  const dataLines = lines.slice(1);
  
  const results = {
    total: dataLines.length,
    success: 0,
    failed: 0,
    details: [] as Record<string, unknown>[]
  };

  const studentIds: string[] = [];

  for (const line of dataLines) {
    const parts = parseCSVLine(line);
    if (parts.length < 6) continue;

    const [apellido, nombre, dni, fechaNac, contacto, email] = parts;
    
    // Parse Date: 14/9/1983 -> 1983-09-14 12:00:00.000Z
    let birthDateObj = null;
    if (fechaNac) {
      const [day, month, year] = fechaNac.split('/');
      if (day && month && year) {
        birthDateObj = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day), 12, 0, 0));
      }
    }

    try {
      // 1. Check if user already exists by email or DNI
      let existingUser = null;
      try {
        existingUser = await pb.collection('users').getFirstListItem(
          pb.filter('email = {:email} || dni = {:dni}', { email, dni })
        );
      } catch (e) {
        if (!(e && typeof e === "object" && "status" in e && e.status === 404)) throw e;
      }

      let studentId;

      if (existingUser) {
        studentId = existingUser.id;
        results.details.push({ email, status: 'User already exists', id: studentId });
      } else {
        const password = randomBytes(32).toString("base64url");
        const newUser = await pb.collection('users').create({
          username: `user_${dni}`,
          email: email,
          emailVisibility: true,
          password,
          passwordConfirm: password,
          name: `${nombre} ${apellido}`,
          firstName: nombre,
          lastName: apellido,
          dni: dni,
          phone: contacto,
          birthDate: birthDateObj ? birthDateObj.toISOString() : null,
          role: 'estudiante'
        });
        studentId = newUser.id;
        results.details.push({ email, status: 'User created', id: studentId });
      }

      studentIds.push(studentId);
      results.success++;

    } catch {
      results.details.push({ email, status: 'Error' });
      results.failed++;
    }
  }

  // Now add all these students to the course
  try {
    const course = await pb.collection('courses').getOne(courseId);
    const currentStudents = course.students || [];
    
    // Merge without duplicates
    const newStudents = Array.from(new Set([...currentStudents, ...studentIds]));
    
    await pb.collection('courses').update(courseId, {
      students: newStudents
    });
    
    results.details.push({ status: 'Course updated', newStudentsCount: newStudents.length });
  } catch {
    results.details.push({ status: 'Course update error' });
  }

  return NextResponse.json(results);
}
