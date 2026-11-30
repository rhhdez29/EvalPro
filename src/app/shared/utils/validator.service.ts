import { Injectable } from '@angular/core';
import { ValidationErrors } from '@angular/forms';

@Injectable({
  providedIn: 'root'
})
export class ValidatorService2 {

  getTextError(errors: ValidationErrors){
    console.log(errors);
    for(const key of Object.keys(errors)){
      switch(key){
        case 'required':
          return 'Este campo es requerido';
        case 'minlength':
          return `Minimo de ${errors['minlength'].requiredLength} caracteres.`;
        case 'min':
          return `Minimo de ${errors['min'].min} caracteres.`;
        case 'email':
          return 'Ingrese un correo valido.'
        case 'invalidFormat':
          return 'Ingrese un correo valido.'
        case 'institutionalEmail':
          return 'Debe ser un correo institucional (@alumno.buap.mx o @correo.buap.mx).'
        case 'teacherEmail':
          return 'Debe ser un correo institucional válido (ej. nombre@correo.buap.mx).'
        case 'max':
          return `Maximo de ${errors['max'].max} caracteres.`;
        case 'minValue':
          return `El valor minimo es ${errors['minValue'].min}.`;
        case 'maxValue':
          return `El valor maximo es ${errors['maxValue'].max}.`;
        case 'dateOrderInvalid':
          return 'La fecha de fin debe ser mayor a la fecha de inicio.';
        case 'insufficientDuration':
          return 'La duracion debe ser mayor a 1 hora.';
        case 'passwordMismatch':
          return 'Las contraseñas no coinciden.';
        case 'numericOnlyPassword':
          return 'La contraseña no puede ser únicamente numérica.';
      }
    }
    return null;
  }

}
