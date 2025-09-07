const fadeElements = document.querySelectorAll('.fade-in');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('show');
        observer.unobserve(entry.target); // prevents re-trigger
      }
    });
  }, { threshold: 0.1 });

  fadeElements.forEach(el => observer.observe(el));

function toggleMenu() {
    document.querySelector(".nav-links").classList.toggle("active");
  }

const coffeeSwiper = new Swiper('.coffeeSwiper', {
    slidesPerView: 1,
    spaceBetween: 20,
    navigation: {
      nextEl: '.coffee-next',
      prevEl: '.coffee-prev',
    },
    breakpoints: {
      768: {
        slidesPerView: 3,
      }
    }
  });

  const dessertSwiper = new Swiper('.dessertSwiper', {
    slidesPerView: 1,
    spaceBetween: 20,
    navigation: {
      nextEl: '.dessert-next',
      prevEl: '.dessert-prev',
    },
    breakpoints: {
      768: {
        slidesPerView: 3,
      }
    }
  });

function toggleSearchBar() {
  const input = document.getElementById("searchInput");
  input.style.display = input.style.display === "inline-block" ? "none" : "inline-block";

  input.style.display = isVisible ? "none" : "inline-block";
  if (!isVisible) input.focus();
}

document.addEventListener("keydown", function(e) {
  if (e.key === "Escape") {
    document.getElementById("searchInput").style.display = "none";
  }
});

function searchCoffeeHub() {
  const query = document.getElementById("searchInput").value.toLowerCase();

  // Target only product descriptions and names
  const items = document.querySelectorAll(".product, .coffee-item, .dessert-item, .menu-item");

  let found = false;

  items.forEach(item => {
    const text = item.textContent.toLowerCase();

    if (text.includes(query) && query.trim() !== "") {
      item.style.backgroundColor = "#fff0f5"; // Light pink highlight
      item.style.border = "2px solid #ff69b4"; // Cute border
      item.style.borderRadius = "10px";
      found = true;
    } else {
      item.style.backgroundColor = "transparent";
      item.style.border = "none";
    }
  });

  if (!found && query.trim() !== "") {
    alert("No matching coffee or dessert found 😢");
  }
}
