// [HORNCAM] js/rendering/lite.js — shader mais leve (igual no PC e no celular).
// MeshStandardMaterial calcula, por luz e por pixel, um brilho especular GGX (PBR) que neste jogo quase não aparece (superfícies foscas, sem reflexo de ambiente).
// Aqui o trecho de especular direto e indireto é removido do shader: sobra o difuso (Lambert) com as mesmas luzes e sombras, bem menos ALU por pixel.
// ?lite=0 na URL volta ao shader completo (para comparar).
(function(){
  if(/[?&]lite=0/.test(location.search))return;
  const C=THREE.ShaderChunk;let s=C.lights_physical_pars_fragment;if(!s)return;
  const n0=s.length;
  s=s.replace(/reflectedLight\.directSpecular\s*\+=[^;]*;/g,'');
  s=s.replace(/void RE_IndirectSpecular_Physical\([^)]*\)\s*\{[\s\S]*?\n\}/,'void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in GeometricContext geometry, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {}');
  C.lights_physical_pars_fragment=s;window.IOD_LITE=n0-s.length;
})();
