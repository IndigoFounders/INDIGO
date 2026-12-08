/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** Solo en /<idioma>/admin: el correo del admin con sesión y los servicios del panel. */
    admin?: { email: string } & import('./server/admin/config').AdminServices;
  }
}
