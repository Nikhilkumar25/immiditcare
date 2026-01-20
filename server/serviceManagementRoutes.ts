// Service Management API Endpoints for IMMIDIT Platform
// These endpoints handle CRUD operations for services with enhanced features

import { Router } from 'express';
import { supabaseAdmin } from './supabaseAdmin';

export const serviceManagementRoutes = Router();

// Get all services (with optional filtering)
serviceManagementRoutes.get('/api/admin/services', async (req, res) => {
    try {
        const { category, immediate_care_eligible } = req.query;

        let query = supabaseAdmin
            .from('services')
            .select('*')
            .order('created_at', { ascending: false });

        if (category) {
            query = query.eq('category', category);
        }
        if (immediate_care_eligible !== undefined) {
            query = query.eq('immediate_care_eligible', immediate_care_eligible === 'true');
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error fetching services:', error);
            return res.status(500).json({ error: error.message });
        }

        res.json(data || []);
    } catch (error) {
        console.error('Failed to fetch services:', error);
        res.status(500).json({ error: 'Failed to fetch services' });
    }
});

// Get single service by ID
serviceManagementRoutes.get('/api/admin/services/:id', async (req, res) => {
    try {
        const { data, error } = await supabaseAdmin
            .from('services')
            .select('*')
            .eq('id', req.params.id)
            .single();

        if (error) {
            if (error.code === 'PGRST116') {
                return res.status(404).json({ error: 'Service not found' });
            }
            return res.status(500).json({ error: error.message });
        }

        res.json(data);
    } catch (error) {
        console.error('Failed to fetch service:', error);
        res.status(500).json({ error: 'Failed to fetch service' });
    }
});

// Create new service
serviceManagementRoutes.post('/api/admin/services', async (req, res) => {
    try {
        const {
            name,
            description,
            category,
            duration,
            base_price,
            icon_url,
            must_carry_checklist,
            procedure_steps,
            optional_addons,
            doctor_recommended_addons,
            requires_doctor,
            immediate_care_eligible,
            immediate_care_price_multiplier,
        } = req.body;

        // Validation
        if (!name || !category || !base_price) {
            return res.status(400).json({
                error: 'name, category, and base_price are required'
            });
        }

        const { data, error } = await supabaseAdmin
            .from('services')
            .insert({
                name,
                description: description || null,
                category,
                duration: duration || 30,
                base_price,
                icon_url: icon_url || null,
                must_carry_checklist: must_carry_checklist || [],
                procedure_steps: procedure_steps || [],
                optional_addons: optional_addons || [],
                doctor_recommended_addons: doctor_recommended_addons || [],
                requires_doctor: requires_doctor || false,
                immediate_care_eligible: immediate_care_eligible || false,
                immediate_care_price_multiplier: immediate_care_price_multiplier || 1.5,
                active: true,
            })
            .select()
            .single();

        if (error) {
            console.error('Error creating service:', error);
            return res.status(500).json({ error: error.message });
        }

        res.status(201).json(data);
    } catch (error) {
        console.error('Failed to create service:', error);
        res.status(500).json({ error: 'Failed to create service' });
    }
});

// Update existing service
serviceManagementRoutes.put('/api/admin/services/:id', async (req, res) => {
    try {
        const {
            name,
            description,
            category,
            duration,
            base_price,
            icon_url,
            must_carry_checklist,
            procedure_steps,
            optional_addons,
            doctor_recommended_addons,
            requires_doctor,
            immediate_care_eligible,
            immediate_care_price_multiplier,
            active,
        } = req.body;

        const updateData: Record<string, any> = {
            updated_at: new Date().toISOString(),
        };

        if (name !== undefined) updateData.name = name;
        if (description !== undefined) updateData.description = description;
        if (category !== undefined) updateData.category = category;
        if (duration !== undefined) updateData.duration = duration;
        if (base_price !== undefined) updateData.base_price = base_price;
        if (icon_url !== undefined) updateData.icon_url = icon_url;
        if (must_carry_checklist !== undefined) updateData.must_carry_checklist = must_carry_checklist;
        if (procedure_steps !== undefined) updateData.procedure_steps = procedure_steps;
        if (optional_addons !== undefined) updateData.optional_addons = optional_addons;
        if (doctor_recommended_addons !== undefined) updateData.doctor_recommended_addons = doctor_recommended_addons;
        if (requires_doctor !== undefined) updateData.requires_doctor = requires_doctor;
        if (immediate_care_eligible !== undefined) updateData.immediate_care_eligible = immediate_care_eligible;
        if (immediate_care_price_multiplier !== undefined) updateData.immediate_care_price_multiplier = immediate_care_price_multiplier;
        if (active !== undefined) updateData.active = active;

        const { data, error } = await supabaseAdmin
            .from('services')
            .update(updateData)
            .eq('id', req.params.id)
            .select()
            .single();

        if (error) {
            console.error('Error updating service:', error);
            return res.status(500).json({ error: error.message });
        }

        res.json(data);
    } catch (error) {
        console.error('Failed to update service:', error);
        res.status(500).json({ error: 'Failed to update service' });
    }
});

// Delete service
serviceManagementRoutes.delete('/api/admin/services/:id', async (req, res) => {
    try {
        const { error } = await supabaseAdmin
            .from('services')
            .delete()
            .eq('id', req.params.id);

        if (error) {
            console.error('Error deleting service:', error);
            return res.status(500).json({ error: error.message });
        }

        res.json({ success: true });
    } catch (error) {
        console.error('Failed to delete service:', error);
        res.status(500).json({ error: 'Failed to delete service' });
    }
});

// Toggle service active status
serviceManagementRoutes.patch('/api/admin/services/:id/toggle-active', async (req, res) => {
    try {
        // First get current status
        const { data: currentService, error: fetchError } = await supabaseAdmin
            .from('services')
            .select('active')
            .eq('id', req.params.id)
            .single();

        if (fetchError) {
            return res.status(500).json({ error: fetchError.message });
        }

        // Toggle the status
        const { data, error } = await supabaseAdmin
            .from('services')
            .update({ active: !currentService.active })
            .eq('id', req.params.id)
            .select()
            .single();

        if (error) {
            console.error('Error toggling service status:', error);
            return res.status(500).json({ error: error.message });
        }

        res.json(data);
    } catch (error) {
        console.error('Failed to toggle service status:', error);
        res.status(500).json({ error: 'Failed to toggle service status' });
    }
});

// Get services by category
serviceManagementRoutes.get('/api/admin/services/category/:category', async (req, res) => {
    try {
        const { data, error } = await supabaseAdmin
            .from('services')
            .select('*')
            .eq('category', req.params.category)
            .order('name');

        if (error) {
            console.error('Error fetching services by category:', error);
            return res.status(500).json({ error: error.message });
        }

        res.json(data || []);
    } catch (error) {
        console.error('Failed to fetch services by category:', error);
        res.status(500).json({ error: 'Failed to fetch services by category' });
    }
});

// Get immediate care eligible services
serviceManagementRoutes.get('/api/admin/services/immediate-care', async (req, res) => {
    try {
        const { data, error } = await supabaseAdmin
            .from('services')
            .select('*')
            .eq('immediate_care_eligible', true)
            .eq('active', true)
            .order('name');

        if (error) {
            console.error('Error fetching immediate care services:', error);
            return res.status(500).json({ error: error.message });
        }

        res.json(data || []);
    } catch (error) {
        console.error('Failed to fetch immediate care services:', error);
        res.status(500).json({ error: 'Failed to fetch immediate care services' });
    }
});
