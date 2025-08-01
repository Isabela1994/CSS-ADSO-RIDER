
let usuarios = [];
let editando = false;
let editIndex = null;

const form = document.getElementById("user-form");
const nombreInput = document.getElementById("nombre");
const emailInput = document.getElementById("email");
const tabla = document.getElementById("user-table");

form.addEventListener("submit", function (e) {
  e.preventDefault();

  const nombre = nombreInput.value.trim();
  const email = emailInput.value.trim();

  if (editando) {
    usuarios[editIndex] = { nombre, email };
    editando = false;
    editIndex = null;
  } else {
    usuarios.push({ nombre, email });
  }

  form.reset();
  mostrarUsuarios();
});

function mostrarUsuarios() {
  tabla.innerHTML = "";
  usuarios.forEach((usuario, index) => {
    const fila = document.createElement("tr");

    fila.innerHTML = `
      <td>${usuario.nombre}</td>
      <td>${usuario.email}</td>
      <td>
        <button onclick="editarUsuario(${index})">Editar</button>
        <button onclick="eliminarUsuario(${index})">Eliminar</button>
      </td>
    `;
    tabla.appendChild(fila);
  });
}

function editarUsuario(index) {
  const usuario = usuarios[index];
  nombreInput.value = usuario.nombre;
  emailInput.value = usuario.email;
  editando = true;
  editIndex = index;
}

function eliminarUsuario(index) {
  usuarios.splice(index, 1);
  mostrarUsuarios();
}

mostrarUsuarios();
