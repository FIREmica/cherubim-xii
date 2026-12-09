// EDEN catalogue ported from the local export; status values describe native implementation only.
export const EDEN_AREAS = [
  {
    "slug": "developer",
    "index": "01",
    "name": "CHERUBIM Developer",
    "short": "Developer",
    "tagline": "Auditor\u00eda, desarrollo y mantenimiento de software.",
    "description": "Gobierno t\u00e9cnico de repositorios: auditor\u00eda de c\u00f3digo, mantenimiento planificado y construcci\u00f3n de cambios autorizados, siempre bajo concesi\u00f3n humana.",
    "priority": 1,
    "status": "pendiente",
    "guardians": [
      "CHX-04",
      "CHX-05",
      "CHX-06",
      "CHX-08",
      "CHX-12"
    ],
    "capabilities": [
      {
        "label": "Auditor\u00eda de c\u00f3digo",
        "status": "operativo-local",
        "note": "Requiere el adaptador analyze-source del motor."
      },
      {
        "label": "Mantenimiento de software",
        "status": "pendiente-motor",
        "note": "Requiere el adaptador propose-improvement del motor."
      },
      {
        "label": "Gobierno de misiones t\u00e9cnicas",
        "status": "parcial-local",
        "note": "Propuesta, autorizaci\u00f3n humana y auditor\u00eda en esta plataforma."
      },
      {
        "label": "Registro de hallazgos y evidencias",
        "status": "operativo-local",
        "note": "Memoria por organizaci\u00f3n con admisi\u00f3n humana."
      }
    ]
  },
  {
    "slug": "security",
    "index": "02",
    "name": "CHERUBIM Security",
    "short": "Security",
    "tagline": "Seguridad defensiva, riesgos y auditor\u00eda.",
    "description": "Control de identidades, permisos y trazabilidad. Toda acci\u00f3n relevante queda registrada y ninguna identidad puede ampliar sus propios privilegios.",
    "priority": 2,
    "status": "operativo",
    "guardians": [
      "CHX-01",
      "CHX-02",
      "CHX-03",
      "CHX-10"
    ],
    "capabilities": [
      {
        "label": "Registro de auditor\u00eda por organizaci\u00f3n",
        "status": "operativo-local",
        "note": "Eventos de acci\u00f3n, actor y severidad."
      },
      {
        "label": "Aislamiento entre organizaciones",
        "status": "parcial-local",
        "note": "Reglas de acceso por propietario en el servidor."
      },
      {
        "label": "Detecci\u00f3n de amenazas",
        "status": "pendiente-motor",
        "note": "Requiere el adaptador diagnose-resources del motor."
      },
      {
        "label": "Veto y validaci\u00f3n estructural",
        "status": "parcial-local",
        "note": "Depende del Consejo XII del motor."
      }
    ]
  },
  {
    "slug": "commerce",
    "index": "03",
    "name": "CHERUBIM Commerce",
    "short": "Commerce",
    "tagline": "Comercio electr\u00f3nico, marketing y ventas.",
    "description": "Oferta comercial de la plataforma: productos por \u00e1rea, planes por segmento y objetivos de venta por organizaci\u00f3n. Sin cobros activos.",
    "priority": 4,
    "status": "operativo",
    "guardians": [
      "CHX-09",
      "CHX-05",
      "CHX-10",
      "CHX-11"
    ],
    "capabilities": [
      {
        "label": "Cat\u00e1logo de productos y planes",
        "status": "parcial-local",
        "note": "Precios, l\u00edmites y funcionalidades configurables."
      },
      {
        "label": "Objetivos comerciales por organizaci\u00f3n",
        "status": "parcial-local",
        "note": "Definidos en el mandato de cada guardi\u00e1n."
      },
      {
        "label": "Campa\u00f1as y mensajer\u00eda",
        "status": "pendiente-motor",
        "note": "Requiere el adaptador de mensajes del motor."
      },
      {
        "label": "Cobros y suscripciones",
        "status": "pendiente-motor",
        "note": "No hay cobros activos en esta fase."
      }
    ]
  },
  {
    "slug": "research",
    "index": "04",
    "name": "CHERUBIM Research",
    "short": "Research",
    "tagline": "Investigaci\u00f3n, conocimiento y an\u00e1lisis.",
    "description": "Memoria organizacional con cuarentena y admisi\u00f3n humana, procedencia de cada fuente y separaci\u00f3n estricta entre propuesta y conocimiento validado.",
    "priority": 3,
    "status": "operativo",
    "guardians": [
      "CHX-11",
      "CHX-07",
      "CHX-08",
      "CHX-03"
    ],
    "capabilities": [
      {
        "label": "Registro de conocimiento en cuarentena",
        "status": "operativo-local",
        "note": "Memory engine por organización con admisión humana explícita."
      },
      {
        "label": "Trazabilidad de fuentes",
        "status": "operativo-local",
        "note": "Cada hecho conserva origen, digest y estado en el almacén firmado."
      },
      {
        "label": "Investigaci\u00f3n documental automatizada",
        "status": "pendiente-motor",
        "note": "Requiere search-local-information y analyze-documents del motor."
      }
    ]
  },
  {
    "slug": "enterprise",
    "index": "05",
    "name": "CHERUBIM Enterprise",
    "short": "Enterprise",
    "tagline": "Administraci\u00f3n de empresas y organizaciones.",
    "description": "Estructura, departamentos, presupuestos y responsabilidades de una organizaci\u00f3n real, con datos y permisos independientes por organizaci\u00f3n.",
    "priority": 5,
    "status": "operativo",
    "guardians": [
      "CHX-08",
      "CHX-05",
      "CHX-03",
      "CHX-01"
    ],
    "capabilities": [
      {
        "label": "Estructura y departamentos",
        "status": "operativo-local",
        "note": "Generados como propuesta y aprobados por una persona."
      },
      {
        "label": "Presupuesto y recursos",
        "status": "parcial-local",
        "note": "Presupuesto mensual declarado por organizaci\u00f3n."
      },
      {
        "label": "Administraci\u00f3n operativa automatizada",
        "status": "parcial-local",
        "note": "Cola determinista, concesión humana separada y trabajador por misión; sin autonomía permanente."
      }
    ]
  },
  {
    "slug": "core",
    "index": "06",
    "name": "CHERUBIM Core",
    "short": "Core",
    "tagline": "Integraciones, API y herramientas para desarrolladores.",
    "description": "Contratos verificados contra el motor real, estado de cada adaptador y herramientas del cat\u00e1logo cerrado por identidad, ruta y tama\u00f1o.",
    "priority": 6,
    "status": "operativo",
    "guardians": [
      "CHX-04",
      "CHX-05",
      "CHX-10",
      "CHX-01"
    ],
    "capabilities": [
      {
        "label": "Contratos de integraci\u00f3n documentados",
        "status": "parcial-local",
        "note": "Rutas reales del motor con su estado de verificaci\u00f3n."
      },
      {
        "label": "Sondeo de conexi\u00f3n del motor",
        "status": "operativo-local",
        "note": "Consulta real a /api/status; informa sin inventar actividad."
      },
      {
        "label": "Claves de API para terceros",
        "status": "pendiente-motor",
        "note": "No habilitadas en esta fase."
      }
    ]
  },
  {
    "slug": "eden",
    "index": "07",
    "name": "ED\u00c9N",
    "short": "ED\u00c9N",
    "tagline": "Creaci\u00f3n y administraci\u00f3n de organizaciones digitales personalizadas.",
    "description": "El usuario describe su organizaci\u00f3n en lenguaje natural y recibe una propuesta completa: estructura, departamentos, mandatos de los doce guardianes, herramientas, recursos, objetivos y criterios de \u00e9xito.",
    "priority": 6,
    "status": "operativo",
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
        "label": "Creaci\u00f3n por lenguaje natural",
        "status": "parcial-local",
        "note": "Propuesta asistida, aprobada siempre por una persona."
      },
      {
        "label": "Mandatos por guardi\u00e1n",
        "status": "parcial-local",
        "note": "Responsabilidades, herramientas y objetivos por organizaci\u00f3n."
      },
      {
        "label": "Memorias y permisos independientes",
        "status": "parcial-local",
        "note": "Almacén estructurado y ACL por organización con admisión humana; sin notas libres ni recuperación semántica."
      },
      {
        "label": "Operaci\u00f3n aut\u00f3noma de la organizaci\u00f3n",
        "status": "pendiente-motor",
        "note": "Requiere el motor CHERUBIM XII conectado."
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
    "label": "Peque\u00f1as y medianas empresas",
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
export const EDEN_PLANS = [
  {
    "code": "free",
    "name": "Free",
    "plan": "Free",
    "limits": {
      "organizations": 1,
      "missionsPerMonth": 5,
      "mandateSlots": 3,
      "declaredBudgetUsd": 0
    },
    "billingEnabled": false,
    "audience": "Profesionales independientes"
  },
  {
    "code": "professional",
    "name": "Professional",
    "plan": "Professional",
    "limits": {
      "organizations": 3,
      "missionsPerMonth": 30,
      "mandateSlots": 12,
      "declaredBudgetUsd": 2000
    },
    "billingEnabled": false,
    "audience": "Peque\u00f1as y medianas empresas"
  },
  {
    "code": "business",
    "name": "Business",
    "plan": "Business",
    "limits": {
      "organizations": 5,
      "missionsPerMonth": 100,
      "mandateSlots": 12,
      "declaredBudgetUsd": 8000
    },
    "billingEnabled": false,
    "audience": "Equipos de desarrollo"
  },
  {
    "code": "enterprise",
    "name": "Enterprise",
    "plan": "Enterprise",
    "limits": {
      "organizations": 999,
      "missionsPerMonth": 9999,
      "mandateSlots": 12,
      "declaredBudgetUsd": 100000
    },
    "billingEnabled": false,
    "audience": "Grandes organizaciones"
  }
] as const;
export type EdenAreaSlug = typeof EDEN_AREAS[number]["slug"];
export type EdenPlanCode = typeof EDEN_PLANS[number]["code"];
export function edenPlan(code:string){return EDEN_PLANS.find(plan=>plan.code===code)??null;}
export const DEVELOPER_LANGUAGES = ["javascript","typescript","jsx","tsx","python","php","java","go","ruby","sql","shell","otro"] as const;
export type DeveloperLanguage = typeof DEVELOPER_LANGUAGES[number];
