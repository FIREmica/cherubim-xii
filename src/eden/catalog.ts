// Port of EDEN commercial catalogue; labels are not execution authority.
export const EDEN_AREAS = [
  {
    "slug": "developer",
    "index": "01",
    "name": "CHERUBIM Developer",
    "short": "Developer",
    "tagline": "Auditoría, desarrollo y mantenimiento de software.",
    "description": "Gobierno técnico de repositorios: auditoría de código, mantenimiento planificado y construcción de cambios autorizados, siempre bajo concesión humana.",
    "guardians": [
      "CHX-04",
      "CHX-05",
      "CHX-06",
      "CHX-08",
      "CHX-12"
    ],
    "capabilities": [
      {
        "label": "Auditoría de código",
        "status": "requires-verification"
      },
      {
        "label": "Mantenimiento de software",
        "status": "requires-verification"
      },
      {
        "label": "Gobierno de misiones técnicas",
        "status": "requires-verification"
      },
      {
        "label": "Registro de hallazgos y evidencias",
        "status": "requires-verification"
      }
    ]
  },
  {
    "slug": "security",
    "index": "02",
    "name": "CHERUBIM Security",
    "short": "Security",
    "tagline": "Seguridad defensiva, riesgos y auditoría.",
    "description": "Control de identidades, permisos y trazabilidad. Toda acción relevante queda registrada y ninguna identidad puede ampliar sus propios privilegios.",
    "guardians": [
      "CHX-01",
      "CHX-02",
      "CHX-03",
      "CHX-10"
    ],
    "capabilities": [
      {
        "label": "Registro de auditoría por organización",
        "status": "requires-verification"
      },
      {
        "label": "Aislamiento entre organizaciones",
        "status": "requires-verification"
      },
      {
        "label": "Detección de amenazas",
        "status": "requires-verification"
      },
      {
        "label": "Veto y validación estructural",
        "status": "requires-verification"
      }
    ]
  },
  {
    "slug": "commerce",
    "index": "03",
    "name": "CHERUBIM Commerce",
    "short": "Commerce",
    "tagline": "Comercio electrónico, marketing y ventas.",
    "description": "Oferta comercial de la plataforma: productos por área, planes por segmento y objetivos de venta por organización. Sin cobros activos.",
    "guardians": [
      "CHX-09",
      "CHX-05",
      "CHX-10",
      "CHX-11"
    ],
    "capabilities": [
      {
        "label": "Catálogo de productos y planes",
        "status": "requires-verification"
      },
      {
        "label": "Objetivos comerciales por organización",
        "status": "requires-verification"
      },
      {
        "label": "Campañas y mensajería",
        "status": "requires-verification"
      },
      {
        "label": "Cobros y suscripciones",
        "status": "requires-verification"
      }
    ]
  },
  {
    "slug": "research",
    "index": "04",
    "name": "CHERUBIM Research",
    "short": "Research",
    "tagline": "Investigación, conocimiento y análisis.",
    "description": "Memoria organizacional con cuarentena y admisión humana, procedencia de cada fuente y separación estricta entre propuesta y conocimiento validado.",
    "guardians": [
      "CHX-11",
      "CHX-07",
      "CHX-08",
      "CHX-03"
    ],
    "capabilities": [
      {
        "label": "Registro de conocimiento en cuarentena",
        "status": "requires-verification"
      },
      {
        "label": "Trazabilidad de fuentes",
        "status": "requires-verification"
      },
      {
        "label": "Investigación documental automatizada",
        "status": "requires-verification"
      }
    ]
  },
  {
    "slug": "enterprise",
    "index": "05",
    "name": "CHERUBIM Enterprise",
    "short": "Enterprise",
    "tagline": "Administración de empresas y organizaciones.",
    "description": "Estructura, departamentos, presupuestos y responsabilidades de una organización real, con datos y permisos independientes por organización.",
    "guardians": [
      "CHX-08",
      "CHX-05",
      "CHX-03",
      "CHX-01"
    ],
    "capabilities": [
      {
        "label": "Estructura y departamentos",
        "status": "requires-verification"
      },
      {
        "label": "Presupuesto y recursos",
        "status": "requires-verification"
      },
      {
        "label": "Administración operativa automatizada",
        "status": "requires-verification"
      }
    ]
  },
  {
    "slug": "core",
    "index": "06",
    "name": "CHERUBIM Core",
    "short": "Core",
    "tagline": "Integraciones, API y herramientas para desarrolladores.",
    "description": "Contratos verificados contra el motor real, estado de cada adaptador y herramientas del catálogo cerrado por identidad, ruta y tamaño.",
    "guardians": [
      "CHX-04",
      "CHX-05",
      "CHX-10",
      "CHX-01"
    ],
    "capabilities": [
      {
        "label": "Contratos de integración documentados",
        "status": "requires-verification"
      },
      {
        "label": "Sondeo de conexión del motor",
        "status": "requires-verification"
      },
      {
        "label": "Claves de API para terceros",
        "status": "requires-verification"
      }
    ]
  },
  {
    "slug": "eden",
    "index": "07",
    "name": "EDÉN",
    "short": "EDÉN",
    "tagline": "Creación y administración de organizaciones digitales personalizadas.",
    "description": "El usuario describe su organización en lenguaje natural y recibe una propuesta completa: estructura, departamentos, mandatos de los doce guardianes, herramientas, recursos, objetivos y criterios de éxito.",
    "guardians": [
      "CHX-01",
      "CHX-02",
      "CHX-03",
      "CHX-04",
      "CHX-05",
      "CHX-06",
      "CHX-07",
      "CHX-08",
      "CHX-09",
      "CHX-10",
      "CHX-11",
      "CHX-12"
    ],
    "capabilities": [
      {
        "label": "Creación por lenguaje natural",
        "status": "requires-verification"
      },
      {
        "label": "Mandatos por guardián",
        "status": "requires-verification"
      },
      {
        "label": "Memorias y permisos independientes",
        "status": "requires-verification"
      },
      {
        "label": "Operación autónoma de la organización",
        "status": "requires-verification"
      }
    ]
  }
] as const;
export const EDEN_SEGMENTS = [
  {
    "id": "independientes",
    "label": "Profesionales independientes",
    "plan": "Free"
  },
  {
    "id": "pymes",
    "label": "Pequeñas y medianas empresas",
    "plan": "Professional"
  },
  {
    "id": "equipos",
    "label": "Equipos de desarrollo",
    "plan": "Business"
  },
  {
    "id": "grandes",
    "label": "Grandes organizaciones",
    "plan": "Enterprise"
  }
] as const;
export type EdenAreaSlug=typeof EDEN_AREAS[number]["slug"];
export function draftOrganization(name:string,objective:string,area:EdenAreaSlug){
 const title=name.trim(),goal=objective.trim();
 if(!title||title.length>100||!goal||goal.length>1000)throw new TypeError("Invalid organization draft");
 const selected=EDEN_AREAS.find(item=>item.slug===area);if(!selected)throw new TypeError("Unknown area");
 return {name:title,objective:goal,area:selected.slug,guardianCandidates:[...selected.guardians],status:"draft" as const,executionAuthorized:false as const,persistent:false as const};
}
