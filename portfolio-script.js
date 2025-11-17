// Matter.js Physics Engine Setup
const Engine = Matter.Engine;
const Render = Matter.Render;
const World = Matter.World;
const Bodies = Matter.Bodies;
const Body = Matter.Body;
const Mouse = Matter.Mouse;
const MouseConstraint = Matter.MouseConstraint;
const Constraint = Matter.Constraint;

class PhysicsPortfolio {
    constructor() {
        this.engine = Engine.create();
        this.canvas = document.getElementById('physics-canvas');
        this.world = this.engine.world;
        this.gravityBalls = [];
        this.particles = [];
        this.mouseConstraint = null;
        
        this.init();
        this.setupEventListeners();
        this.createGravityBalls();
        this.createParticleSystem();
        this.animate();
    }

    init() {
        // Disable default gravity for custom effects
        this.engine.world.gravity.y = 0.5;
        this.engine.world.gravity.x = 0;

        // Setup renderer
        this.render = Render.create({
            canvas: this.canvas,
            engine: this.engine,
            options: {
                width: window.innerWidth,
                height: window.innerHeight,
                wireframes: false,
                background: 'transparent',
                showVelocity: false,
                showAngleIndicator: false,
                showDebug: false
            }
        });

        // Setup mouse control
        const mouse = Mouse.create(this.canvas);
        this.mouseConstraint = MouseConstraint.create(this.engine, {
            mouse: mouse,
            constraint: {
                stiffness: 0.2,
                render: {
                    visible: false
                }
            }
        });

        World.add(this.world, this.mouseConstraint);

        // Create boundaries
        this.createBoundaries();

        // Start rendering
        Render.run(this.render);
        Engine.run(this.engine);
    }

    createBoundaries() {
        const walls = [
            // Bottom
            Bodies.rectangle(window.innerWidth / 2, window.innerHeight + 30, window.innerWidth, 60, { 
                isStatic: true,
                render: { visible: false }
            }),
            // Top
            Bodies.rectangle(window.innerWidth / 2, -30, window.innerWidth, 60, { 
                isStatic: true,
                render: { visible: false }
            }),
            // Left
            Bodies.rectangle(-30, window.innerHeight / 2, 60, window.innerHeight, { 
                isStatic: true,
                render: { visible: false }
            }),
            // Right
            Bodies.rectangle(window.innerWidth + 30, window.innerHeight / 2, 60, window.innerHeight, { 
                isStatic: true,
                render: { visible: false }
            })
        ];

        World.add(this.world, walls);
    }

    createGravityBalls() {
        const colors = ['#00f5ff', '#7c3aed', '#ff0080', '#ff6b35'];
        
        for (let i = 0; i < 8; i++) {
            const ball = Bodies.circle(
                Math.random() * window.innerWidth,
                Math.random() * window.innerHeight,
                Math.random() * 20 + 15,
                {
                    restitution: 0.8,
                    friction: 0.001,
                    render: {
                        fillStyle: colors[i % colors.length],
                        strokeStyle: colors[i % colors.length],
                        lineWidth: 2
                    }
                }
            );

            // Add some initial velocity
            Body.applyForce(ball, ball.position, {
                x: (Math.random() - 0.5) * 0.01,
                y: (Math.random() - 0.5) * 0.01
            });

            this.gravityBalls.push(ball);
        }

        World.add(this.world, this.gravityBalls);
    }

    createParticleSystem() {
        const particleCount = 50;
        
        for (let i = 0; i < particleCount; i++) {
            const particle = Bodies.circle(
                Math.random() * window.innerWidth,
                Math.random() * window.innerHeight,
                Math.random() * 3 + 1,
                {
                    restitution: 0.6,
                    friction: 0.001,
                    render: {
                        fillStyle: `rgba(0, 245, 255, ${Math.random() * 0.5 + 0.3})`,
                        strokeStyle: 'transparent'
                    }
                }
            );

            this.particles.push(particle);
        }

        World.add(this.world, this.particles);
    }

    addMouseInteraction() {
        let mousePos = { x: 0, y: 0 };
        
        this.canvas.addEventListener('mousemove', (e) => {
            mousePos.x = e.clientX;
            mousePos.y = e.clientY;

            // Apply attraction force to gravity balls
            this.gravityBalls.forEach(ball => {
                const distance = Math.sqrt(
                    Math.pow(mousePos.x - ball.position.x, 2) + 
                    Math.pow(mousePos.y - ball.position.y, 2)
                );

                if (distance < 200) {
                    const force = 0.0001 * (200 - distance) / distance;
                    const angle = Math.atan2(mousePos.y - ball.position.y, mousePos.x - ball.position.x);
                    
                    Body.applyForce(ball, ball.position, {
                        x: Math.cos(angle) * force,
                        y: Math.sin(angle) * force
                    });
                }
            });

            // Apply repulsion to particles
            this.particles.forEach(particle => {
                const distance = Math.sqrt(
                    Math.pow(mousePos.x - particle.position.x, 2) + 
                    Math.pow(mousePos.y - particle.position.y, 2)
                );

                if (distance < 100) {
                    const force = 0.00005 * (100 - distance) / distance;
                    const angle = Math.atan2(particle.position.y - mousePos.y, particle.position.x - mousePos.x);
                    
                    Body.applyForce(particle, particle.position, {
                        x: Math.cos(angle) * force,
                        y: Math.sin(angle) * force
                    });
                }
            });
        });

        // Click to add new gravity ball
        this.canvas.addEventListener('click', (e) => {
            const colors = ['#00f5ff', '#7c3aed', '#ff0080', '#ff6b35'];
            const ball = Bodies.circle(
                e.clientX,
                e.clientY,
                Math.random() * 15 + 10,
                {
                    restitution: 0.8,
                    friction: 0.001,
                    render: {
                        fillStyle: colors[Math.floor(Math.random() * colors.length)],
                        strokeStyle: colors[Math.floor(Math.random() * colors.length)],
                        lineWidth: 2
                    }
                }
            );

            World.add(this.world, ball);
            this.gravityBalls.push(ball);

            // Remove old balls if too many
            if (this.gravityBalls.length > 15) {
                const oldBall = this.gravityBalls.shift();
                World.remove(this.world, oldBall);
            }
        });
    }

    animate() {
        // Add some random forces to keep things moving
        setInterval(() => {
            this.gravityBalls.forEach(ball => {
                if (Math.random() < 0.1) {
                    Body.applyForce(ball, ball.position, {
                        x: (Math.random() - 0.5) * 0.005,
                        y: (Math.random() - 0.5) * 0.005
                    });
                }
            });
        }, 2000);

        // Particle regeneration
        setInterval(() => {
            this.particles.forEach((particle, index) => {
                if (particle.position.y > window.innerHeight + 100 || 
                    particle.position.x < -100 || 
                    particle.position.x > window.innerWidth + 100) {
                    
                    World.remove(this.world, particle);
                    
                    const newParticle = Bodies.circle(
                        Math.random() * window.innerWidth,
                        -50,
                        Math.random() * 3 + 1,
                        {
                            restitution: 0.6,
                            friction: 0.001,
                            render: {
                                fillStyle: `rgba(0, 245, 255, ${Math.random() * 0.5 + 0.3})`,
                                strokeStyle: 'transparent'
                            }
                        }
                    );
                    
                    this.particles[index] = newParticle;
                    World.add(this.world, newParticle);
                }
            });
        }, 5000);
    }

    handleResize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.render.canvas.width = window.innerWidth;
        this.render.canvas.height = window.innerHeight;
        this.render.options.width = window.innerWidth;
        this.render.options.height = window.innerHeight;
        
        // Remove old boundaries and create new ones
        World.clear(this.world);
        this.createBoundaries();
        World.add(this.world, [...this.gravityBalls, ...this.particles, this.mouseConstraint]);
    }

    setupEventListeners() {
        window.addEventListener('resize', () => this.handleResize());
        this.addMouseInteraction();
    }
}

// Navigation functionality
class Navigation {
    constructor() {
        this.hamburger = document.querySelector('.hamburger');
        this.navMenu = document.querySelector('.nav-menu');
        this.navLinks = document.querySelectorAll('.nav-link');
        
        this.init();
    }

    init() {
        this.hamburger.addEventListener('click', () => {
            this.hamburger.classList.toggle('active');
            this.navMenu.classList.toggle('active');
        });

        this.navLinks.forEach(link => {
            link.addEventListener('click', () => {
                this.hamburger.classList.remove('active');
                this.navMenu.classList.remove('active');
            });
        });

        // Navbar scroll effect
        window.addEventListener('scroll', () => {
            const navbar = document.querySelector('.navbar');
            if (window.scrollY > 100) {
                navbar.style.background = 'rgba(10, 10, 10, 0.95)';
            } else {
                navbar.style.background = 'rgba(10, 10, 10, 0.9)';
            }
        });
    }
}

// Scroll animations
class ScrollAnimations {
    constructor() {
        this.observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };
        
        this.init();
    }

    init() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, this.observerOptions);

        // Observe elements for scroll animations
        const animatedElements = document.querySelectorAll('.highlight-item, .skill-category, .project-card, .contact-method');
        
        animatedElements.forEach(el => {
            el.style.opacity = '0';
            el.style.transform = 'translateY(30px)';
            el.style.transition = 'all 0.6s ease';
            observer.observe(el);
        });
    }
}

// Floating elements animation
class FloatingElements {
    constructor() {
        this.elements = document.querySelectorAll('.floating-element');
        this.init();
    }

    init() {
        this.elements.forEach((element, index) => {
            element.addEventListener('mouseover', () => {
                element.style.animation = 'none';
                element.style.transform = 'scale(1.2) rotate(10deg)';
            });

            element.addEventListener('mouseout', () => {
                element.style.animation = `float 6s ease-in-out infinite`;
                element.style.animationDelay = `${index}s`;
                element.style.transform = 'scale(1) rotate(0deg)';
            });

            element.addEventListener('click', () => {
                // Create burst effect
                this.createBurstEffect(element);
            });
        });
    }

    createBurstEffect(element) {
        const rect = element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.style.position = 'fixed';
            particle.style.left = centerX + 'px';
            particle.style.top = centerY + 'px';
            particle.style.width = '4px';
            particle.style.height = '4px';
            particle.style.background = '#00f5ff';
            particle.style.borderRadius = '50%';
            particle.style.pointerEvents = 'none';
            particle.style.zIndex = '1000';
            
            document.body.appendChild(particle);

            const angle = (i / 8) * Math.PI * 2;
            const distance = 100;
            
            particle.animate([
                { transform: 'translate(0, 0) scale(1)', opacity: 1 },
                { 
                    transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) scale(0)`, 
                    opacity: 0 
                }
            ], {
                duration: 800,
                easing: 'ease-out'
            }).onfinish = () => {
                particle.remove();
            };
        }
    }
}

// Contact physics playground
class ContactPhysics {
    constructor() {
        this.playground = document.getElementById('contact-physics');
        this.engine = Engine.create();
        this.world = this.engine.world;
        this.balls = [];
        
        if (this.playground) {
            this.init();
        }
    }

    init() {
        this.engine.world.gravity.y = 0.8;

        this.render = Render.create({
            element: this.playground,
            engine: this.engine,
            options: {
                width: 400,
                height: 400,
                wireframes: false,
                background: 'transparent',
                showVelocity: false,
                showAngleIndicator: false,
                showDebug: false
            }
        });

        // Create boundaries
        const walls = [
            Bodies.rectangle(200, 410, 400, 20, { isStatic: true, render: { visible: false } }),
            Bodies.rectangle(200, -10, 400, 20, { isStatic: true, render: { visible: false } }),
            Bodies.rectangle(-10, 200, 20, 400, { isStatic: true, render: { visible: false } }),
            Bodies.rectangle(410, 200, 20, 400, { isStatic: true, render: { visible: false } })
        ];

        World.add(this.world, walls);

        // Create interactive balls
        this.createContactBalls();

        // Add mouse control
        const mouse = Mouse.create(this.render.canvas);
        const mouseConstraint = MouseConstraint.create(this.engine, {
            mouse: mouse,
            constraint: {
                stiffness: 0.2,
                render: { visible: false }
            }
        });

        World.add(this.world, mouseConstraint);

        Render.run(this.render);
        Engine.run(this.engine);

        // Add click to create new balls
        this.render.canvas.addEventListener('click', (e) => {
            const rect = this.render.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            this.addBall(x, y);
        });
    }

    createContactBalls() {
        const colors = ['#00f5ff', '#7c3aed', '#ff0080', '#ff6b35'];
        
        for (let i = 0; i < 6; i++) {
            const ball = Bodies.circle(
                50 + i * 50,
                50 + Math.random() * 100,
                Math.random() * 15 + 10,
                {
                    restitution: 0.9,
                    friction: 0.001,
                    render: {
                        fillStyle: colors[i % colors.length],
                        strokeStyle: colors[i % colors.length],
                        lineWidth: 2
                    }
                }
            );

            this.balls.push(ball);
        }

        World.add(this.world, this.balls);
    }

    addBall(x, y) {
        const colors = ['#00f5ff', '#7c3aed', '#ff0080', '#ff6b35'];
        const ball = Bodies.circle(
            x,
            y,
            Math.random() * 15 + 10,
            {
                restitution: 0.9,
                friction: 0.001,
                render: {
                    fillStyle: colors[Math.floor(Math.random() * colors.length)],
                    strokeStyle: colors[Math.floor(Math.random() * colors.length)],
                    lineWidth: 2
                }
            }
        );

        World.add(this.world, ball);
        this.balls.push(ball);

        // Remove old balls if too many
        if (this.balls.length > 12) {
            const oldBall = this.balls.shift();
            World.remove(this.world, oldBall);
        }
    }
}

// Particle cursor trail
class CursorTrail {
    constructor() {
        this.particles = [];
        this.mouse = { x: 0, y: 0 };
        this.init();
    }

    init() {
        document.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
            
            if (Math.random() < 0.3) {
                this.addParticle();
            }
        });

        this.animate();
    }

    addParticle() {
        const particle = {
            x: this.mouse.x + (Math.random() - 0.5) * 20,
            y: this.mouse.y + (Math.random() - 0.5) * 20,
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            life: 1,
            decay: Math.random() * 0.02 + 0.01,
            size: Math.random() * 3 + 1
        };

        this.particles.push(particle);
    }

    animate() {
        const canvas = document.createElement('canvas');
        canvas.style.position = 'fixed';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.pointerEvents = 'none';
        canvas.style.zIndex = '999';
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        document.body.appendChild(canvas);
        const ctx = canvas.getContext('2d');

        const loop = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            this.particles.forEach((particle, index) => {
                particle.x += particle.vx;
                particle.y += particle.vy;
                particle.life -= particle.decay;

                if (particle.life <= 0) {
                    this.particles.splice(index, 1);
                    return;
                }

                ctx.save();
                ctx.globalAlpha = particle.life;
                ctx.fillStyle = '#00f5ff';
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });

            requestAnimationFrame(loop);
        };

        loop();

        // Handle resize
        window.addEventListener('resize', () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        });
    }
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new PhysicsPortfolio();
    new Navigation();
    new ScrollAnimations();
    new FloatingElements();
    new ContactPhysics();
    new CursorTrail();

    // Smooth scrolling for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});
