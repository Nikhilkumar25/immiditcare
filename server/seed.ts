import { supabaseAdmin } from './supabaseAdmin';

async function seed() {
  console.log('Starting seed...');

  try {
    // Seed admin user
    const { data: adminProfile, error: adminError } = await supabaseAdmin
      .from('profiles')
      .upsert({
        id: 'admin-user-id-12345',
        phone: '919999999999',
        full_name: 'Admin User',
        role: 'admin',
        age: 35,
        gender: 'Male',
        blood_group: 'O+',
      }, { onConflict: 'id' })
      .select()
      .single();

    if (adminError && adminError.code !== '23505') {
      console.error('Error seeding admin:', adminError);
    } else {
      console.log('✓ Admin user created');
    }

    // Seed 3 demo nurses
    const nurses = [
      {
        id: 'nurse-001',
        full_name: 'Sarah Johnson',
        specialization: ['IV Therapy', 'Wound Care'],
        experience_years: 8,
        rating: 4.8,
        total_bookings: 156,
        phone: '919876543210',
        email: 'sarah.johnson@immidit.com',
      },
      {
        id: 'nurse-002',
        full_name: 'Michael Chen',
        specialization: ['Injections', 'Health Checkup'],
        experience_years: 5,
        rating: 4.9,
        total_bookings: 203,
        phone: '919876543211',
        email: 'michael.chen@immidit.com',
      },
      {
        id: 'nurse-003',
        full_name: 'Priya Sharma',
        specialization: ['IV Therapy', 'Injections', 'Wound Care'],
        experience_years: 12,
        rating: 5.0,
        total_bookings: 421,
        phone: '919876543212',
        email: 'priya.sharma@immidit.com',
      },
    ];

    for (const nurse of nurses) {
      const { error: nurseError } = await supabaseAdmin
        .from('nurses')
        .upsert(nurse, { onConflict: 'id' });

      if (nurseError && nurseError.code !== '23505') {
        console.error(`Error seeding nurse ${nurse.full_name}:`, nurseError);
      } else {
        console.log(`✓ Nurse ${nurse.full_name} created`);
      }

      // Create nurse profile
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .upsert({
          id: nurse.id,
          phone: nurse.phone,
          full_name: nurse.full_name,
          role: 'nurse',
          age: 30,
          gender: 'Other',
        }, { onConflict: 'id' });

      if (profileError && profileError.code !== '23505') {
        console.error(`Error creating profile for ${nurse.full_name}:`, profileError);
      }

      // Add availability slots for next 7 days
      const availabilitySlots = [];
      const startDate = new Date();
      
      for (let day = 0; day < 7; day++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + day);
        
        // Morning slot
        const morningStart = new Date(date);
        morningStart.setHours(9, 0, 0, 0);
        const morningEnd = new Date(date);
        morningEnd.setHours(12, 0, 0, 0);
        
        availabilitySlots.push({
          nurse_id: nurse.id,
          date: date.toISOString().split('T')[0],
          start_time: morningStart.toISOString(),
          end_time: morningEnd.toISOString(),
          is_available: true,
        });

        // Evening slot
        const eveningStart = new Date(date);
        eveningStart.setHours(14, 0, 0, 0);
        const eveningEnd = new Date(date);
        eveningEnd.setHours(18, 0, 0, 0);
        
        availabilitySlots.push({
          nurse_id: nurse.id,
          date: date.toISOString().split('T')[0],
          start_time: eveningStart.toISOString(),
          end_time: eveningEnd.toISOString(),
          is_available: true,
        });
      }

      const { error: availError } = await supabaseAdmin
        .from('availability')
        .upsert(availabilitySlots, { onConflict: 'nurse_id,date,start_time' });

      if (availError) {
        console.error(`Error creating availability for ${nurse.full_name}:`, availError);
      } else {
        console.log(`✓ Availability created for ${nurse.full_name}`);
      }
    }

    console.log('✓ Seed completed successfully!');
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
}

seed();
